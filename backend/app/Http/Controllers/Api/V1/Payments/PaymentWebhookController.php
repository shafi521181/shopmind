<?php

namespace App\Http\Controllers\Api\V1\Payments;

use App\Http\Controllers\Controller;
use App\Services\Payments\PaymentWebhookService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PaymentWebhookController extends Controller
{
    public function __construct(
        private readonly PaymentWebhookService $webhooks,
    ) {}

    public function __invoke(Request $request, string $provider): JsonResponse
    {
        $raw = $request->getContent();
        $payload = $request->all();
        $headers = [];
        foreach ([
            'X-Sandbox-Signature',
            'X-Signature',
            'X-Bkash-Signature',
            'Authorization',
        ] as $header) {
            if ($request->headers->has($header)) {
                $headers[$header] = (string) $request->headers->get($header);
            }
        }

        $event = $this->webhooks->handle($provider, $headers, $payload, $raw);

        return ApiResponse::data([
            'event_uuid' => $event->event_uuid,
            'processing_status' => $event->processing_status,
            'signature_status' => $event->signature_status,
            'is_sandbox_provider' => $provider === 'sandbox',
        ]);
    }
}
