<?php

namespace App\Http\Controllers\Api\V1\Shipping;

use App\Exceptions\DomainException;
use App\Http\Controllers\Controller;
use App\Services\Shipping\CourierTrackingSyncService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

/**
 * Courier webhook receivers — signal only.
 * Status is never taken from the payload alone; we re-fetch via documented provider status APIs.
 */
class ShippingWebhookController extends Controller
{
    public function __construct(
        private readonly CourierTrackingSyncService $sync,
    ) {}

    public function pathao(Request $request): JsonResponse
    {
        $secret = (string) config('shopmind.shipping_providers.pathao.webhook_secret', '');
        if ($secret === '') {
            throw new DomainException('Pathao webhook is not configured.', 503, 'shipping_webhook_not_configured');
        }

        $signature = (string) $request->header('X-PATHAO-Signature', '');
        if ($signature === '' || ! hash_equals($secret, $signature)) {
            throw new DomainException('Invalid Pathao webhook signature.', 401, 'shipping_webhook_unauthorized');
        }

        $payload = $request->all();
        $event = (string) ($payload['event'] ?? '');

        // Documented handshake from Pathao merchant webhook integration.
        if ($event === 'webhook_integration') {
            return $this->pathaoResponse(['message' => 'Successfully accepted webhook_integration'], 202, $secret);
        }

        $consignmentId = (string) ($payload['consignment_id'] ?? '');
        if ($consignmentId === '') {
            return $this->pathaoResponse(['message' => 'Ignored — missing consignment_id'], 202, $secret);
        }

        // Replay protection: Idempotency-Key header, else event+consignment fingerprint.
        $idempotency = (string) $request->header('Idempotency-Key', '');
        if ($idempotency === '') {
            $idempotency = hash('sha256', $event.'|'.$consignmentId.'|'.(string) ($payload['updated_at'] ?? $payload['timestamp'] ?? ''));
        }
        $cacheKey = 'shopmind.pathao.webhook.'.$idempotency;
        if (cache()->has($cacheKey)) {
            return $this->pathaoResponse(['message' => 'Duplicate webhook ignored'], 202, $secret);
        }
        cache()->put($cacheKey, 1, now()->addDay());

        try {
            $this->sync->syncByProviderShipmentId('pathao', $consignmentId);
        } catch (DomainException $e) {
            if ($e->errorCode() === 'shipment_not_found') {
                // Acknowledge unknown consignments so Pathao does not delete the webhook integration.
                Log::info('pathao.webhook.unknown_consignment', ['consignment_id' => $consignmentId]);

                return $this->pathaoResponse(['message' => 'Acknowledged — shipment not local'], 202, $secret);
            }
            throw $e;
        }

        return $this->pathaoResponse(['message' => 'Tracking sync completed from provider API'], 202, $secret);
    }

    public function steadfast(Request $request): JsonResponse
    {
        $token = (string) config('shopmind.shipping_providers.steadfast.webhook_token', '');
        if ($token === '') {
            throw new DomainException('Steadfast webhook is not configured.', 503, 'shipping_webhook_not_configured');
        }

        $auth = (string) $request->header('Authorization', '');
        $expected = 'Bearer '.$token;
        if ($auth === '' || ! hash_equals($expected, $auth)) {
            throw new DomainException('Invalid Steadfast webhook authorization.', 401, 'shipping_webhook_unauthorized');
        }

        if ((bool) config('shopmind.shipping_providers.steadfast.webhook_require_signature', false)) {
            $signature = (string) $request->header('X-Signature', '');
            $raw = $request->getContent();
            $computed = hash_hmac('sha256', $raw, $token);
            if ($signature === '' || ! hash_equals($computed, $signature)) {
                throw new DomainException('Invalid Steadfast webhook signature.', 401, 'shipping_webhook_unauthorized');
            }
        }

        $payload = $request->all();
        $consignmentId = (string) ($payload['consignment_id'] ?? $payload['data']['consignment_id'] ?? '');
        if ($consignmentId === '') {
            return response()->json(['message' => 'Ignored — missing consignment_id'], 200);
        }

        $idempotency = (string) $request->header('Idempotency-Key', '');
        if ($idempotency !== '') {
            $cacheKey = 'shopmind.steadfast.webhook.'.$idempotency;
            if (cache()->has($cacheKey)) {
                return response()->json(['message' => 'Duplicate webhook ignored'], 200);
            }
            cache()->put($cacheKey, 1, now()->addDay());
        }

        try {
            $this->sync->syncByProviderShipmentId('steadfast', $consignmentId);
        } catch (DomainException $e) {
            if ($e->errorCode() === 'shipment_not_found') {
                return response()->json(['message' => 'Acknowledged — shipment not local'], 200);
            }
            throw $e;
        }

        return response()->json(['message' => 'Tracking sync completed from provider API'], 200);
    }

    /**
     * @param  array<string, mixed>  $body
     */
    private function pathaoResponse(array $body, int $status, string $secret): JsonResponse
    {
        return response()
            ->json($body, $status)
            ->header('X-Pathao-Merchant-Webhook-Integration-Secret', $secret);
    }
}
