<?php

namespace App\Http\Controllers\Api\V1\Ai;

use App\Http\Controllers\Controller;
use App\Services\Ai\AiFeatureGate;
use App\Services\Ai\AiSessionService;
use App\Services\Ai\ShoppingAssistantService;
use App\Services\Ai\SupportRoutingService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AiAssistantController extends Controller
{
    public function __construct(
        private readonly AiSessionService $sessions,
        private readonly ShoppingAssistantService $assistant,
        private readonly SupportRoutingService $routing,
        private readonly AiFeatureGate $features,
    ) {}

    public function startSession(Request $request): JsonResponse
    {
        $this->features->assert('assistant_enabled');
        $data = $request->validate([
            'locale' => ['nullable', 'in:en,bn'],
            'purpose' => ['nullable', 'string', 'max:64'],
        ]);

        $session = $this->sessions->start(
            $request->user(),
            $data['purpose'] ?? 'shopping_assistant',
            $data['locale'] ?? config('shopmind.ai.default_locale', 'en'),
        );

        return ApiResponse::data([
            'session_token' => $session->session_token,
            'locale' => $session->locale,
            'provider' => $session->provider,
            'is_sandbox' => $session->is_sandbox,
            'mode_label' => config('shopmind.ai.mode_label'),
            'confidence_calibrated' => false,
        ], 201);
    }

    public function showSession(Request $request, string $sessionToken): JsonResponse
    {
        $session = $this->sessions->findByToken($sessionToken);
        $this->sessions->assertAccessible($session, $request->user());

        return ApiResponse::data($session->load(['messages', 'recommendations.product']));
    }

    public function chat(Request $request, string $sessionToken): JsonResponse
    {
        $data = $request->validate([
            'message' => ['required', 'string', 'max:4000'],
            'product_ids' => ['nullable', 'array', 'max:5'],
            'product_ids.*' => ['integer'],
            'product_id' => ['nullable', 'integer'],
            'budget_minor' => ['nullable', 'integer', 'min:0'],
        ]);

        $this->features->assert('assistant_enabled');
        $session = $this->sessions->findByToken($sessionToken);
        $this->sessions->assertAccessible($session, $request->user());
        $result = $this->assistant->chat($session, $data['message'], [
            'product_ids' => $data['product_ids'] ?? [],
            'product_id' => $data['product_id'] ?? null,
            'budget_minor' => $data['budget_minor'] ?? null,
        ], $request->user());

        return ApiResponse::data($result);
    }

    public function stream(Request $request, string $sessionToken): StreamedResponse
    {
        $data = $request->validate([
            'message' => ['required', 'string', 'max:4000'],
        ]);

        if (! config('shopmind.ai.streaming')) {
            abort(response()->json(['message' => 'Streaming disabled.', 'code' => 'streaming_disabled'], 422));
        }

        $this->features->assert('assistant_enabled');
        $session = $this->sessions->findByToken($sessionToken);
        $this->sessions->assertAccessible($session, $request->user());

        return response()->stream(function () use ($session, $data, $request) {
            foreach ($this->assistant->streamChat($session, $data['message'], $request->user()) as $delta) {
                echo 'data: '.json_encode(['delta' => $delta], JSON_UNESCAPED_UNICODE)."\n\n";
                if (function_exists('ob_flush')) {
                    @ob_flush();
                }
                flush();
            }
            echo "data: {\"done\":true}\n\n";
        }, 200, [
            'Content-Type' => 'text/event-stream',
            'Cache-Control' => 'no-cache',
            'X-Accel-Buffering' => 'no',
        ]);
    }

    public function escalate(Request $request, string $sessionToken): JsonResponse
    {
        $data = $request->validate([
            'reason' => ['required', 'string', 'max:500'],
        ]);

        $session = $this->sessions->findByToken($sessionToken);
        $this->sessions->assertAccessible($session, $request->user());

        return ApiResponse::data(
            $this->routing->route($session, $data['reason'], $request->user())
        );
    }

    public function close(Request $request, string $sessionToken): JsonResponse
    {
        $session = $this->sessions->findByToken($sessionToken);
        $this->sessions->assertAccessible($session, $request->user());

        return ApiResponse::data($this->sessions->close($session));
    }
}
