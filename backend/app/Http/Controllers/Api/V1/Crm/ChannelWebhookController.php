<?php

namespace App\Http\Controllers\Api\V1\Crm;

use App\Http\Controllers\Controller;
use App\Services\Crm\ChannelWebhookService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class ChannelWebhookController extends Controller
{
    public function __construct(
        private readonly ChannelWebhookService $webhooks,
    ) {}

    /**
     * Meta hub challenge (GET) or inbound event (POST).
     */
    public function __invoke(Request $request, string $channel): JsonResponse|Response
    {
        if ($request->isMethod('get')) {
            return $this->verifySubscription($request, $channel);
        }

        $raw = $request->getContent();
        $headers = [];
        foreach ([
            'X-Website-Signature',
            'X-Hub-Signature-256',
            'X-Hub-Signature',
            'X-WhatsApp-Signature',
            'Authorization',
        ] as $header) {
            if ($request->headers->has($header)) {
                $headers[$header] = (string) $request->headers->get($header);
            }
        }

        $event = $this->webhooks->handle($channel, $headers, $request->all(), $raw);

        return ApiResponse::data([
            'event_uuid' => $event->event_uuid,
            'processing_status' => $event->processing_status,
            'signature_status' => $event->signature_status,
            'channel' => $channel,
        ]);
    }

    private function verifySubscription(Request $request, string $channel): Response
    {
        $mode = (string) $request->query('hub_mode', $request->query('hub.mode', ''));
        $token = (string) $request->query('hub_verify_token', $request->query('hub.verify_token', ''));
        $challenge = (string) $request->query('hub_challenge', $request->query('hub.challenge', ''));

        $expected = match ($channel) {
            'whatsapp' => (string) config('shopmind.crm.channels.whatsapp.webhook_verify_token'),
            'messenger' => (string) config('shopmind.crm.channels.messenger.webhook_verify_token'),
            'instagram' => (string) config('shopmind.crm.channels.instagram.webhook_verify_token'),
            default => '',
        };

        if ($mode === 'subscribe' && $expected !== '' && hash_equals($expected, $token)) {
            return response($challenge, 200)->header('Content-Type', 'text/plain');
        }

        return response('Forbidden', 403);
    }
}
