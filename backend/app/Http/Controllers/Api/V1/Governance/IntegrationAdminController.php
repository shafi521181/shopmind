<?php

namespace App\Http\Controllers\Api\V1\Governance;

use App\Http\Controllers\Controller;
use App\Models\ApiCredential;
use App\Models\IntegrationEvent;
use App\Models\Webhook;
use App\Models\WebhookDelivery;
use App\Services\Governance\GovernanceService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class IntegrationAdminController extends Controller
{
    public function __construct(
        private readonly GovernanceService $governance,
    ) {}

    public function credentials(Request $request): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('settings.manage'), 403);

        $rows = ApiCredential::query()->latest('id')->get()->map(fn (ApiCredential $c) => [
            'id' => $c->id,
            'name' => $c->name,
            'key_prefix' => $c->key_prefix,
            'scopes' => $c->scopes,
            'last_used_at' => $c->last_used_at,
            'expires_at' => $c->expires_at,
            'revoked_at' => $c->revoked_at,
            'created_at' => $c->created_at,
            'secret' => null,
        ]);

        return ApiResponse::data($rows);
    }

    public function createCredential(Request $request): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('settings.manage'), 403);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'scopes' => ['nullable', 'array'],
            'expires_at' => ['nullable', 'date'],
        ]);

        $minted = $this->governance->mintApiSecret();
        $credential = ApiCredential::query()->create([
            'name' => $data['name'],
            'key_prefix' => $minted['prefix'],
            'secret_hash' => $minted['hash'],
            'scopes' => $data['scopes'] ?? [],
            'created_by' => $request->user()->id,
            'expires_at' => $data['expires_at'] ?? null,
        ]);

        $this->governance->audit('integration.credential.create', $credential, null, [
            'name' => $credential->name,
            'key_prefix' => $credential->key_prefix,
        ], $request->user());

        return ApiResponse::data([
            'id' => $credential->id,
            'name' => $credential->name,
            'key_prefix' => $credential->key_prefix,
            'scopes' => $credential->scopes,
            'expires_at' => $credential->expires_at,
            'secret' => $minted['plaintext'],
            'note' => 'Secret shown once. It cannot be retrieved again.',
        ], 201);
    }

    public function rotateCredential(Request $request, ApiCredential $credential): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('settings.manage'), 403);
        abort_if($credential->revoked_at !== null, 422, 'Credential is revoked.');

        $minted = $this->governance->mintApiSecret();
        $before = ['key_prefix' => $credential->key_prefix];
        $credential->forceFill([
            'key_prefix' => $minted['prefix'],
            'secret_hash' => $minted['hash'],
        ])->save();

        $this->governance->revise('api_credentials', (string) $credential->id, $before, [
            'key_prefix' => $credential->key_prefix,
        ], $request->user(), 'rotation');
        $this->governance->audit('integration.credential.rotate', $credential, $before, [
            'key_prefix' => $credential->key_prefix,
        ], $request->user());

        return ApiResponse::data([
            'id' => $credential->id,
            'key_prefix' => $credential->key_prefix,
            'secret' => $minted['plaintext'],
            'note' => 'Rotated secret shown once.',
        ]);
    }

    public function revokeCredential(Request $request, ApiCredential $credential): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('settings.manage'), 403);
        $credential->forceFill(['revoked_at' => now()])->save();
        $this->governance->audit('integration.credential.revoke', $credential, null, [
            'revoked_at' => $credential->revoked_at,
        ], $request->user());

        return ApiResponse::data([
            'id' => $credential->id,
            'revoked_at' => $credential->revoked_at,
            'secret' => null,
        ]);
    }

    public function webhooks(): JsonResponse
    {
        $rows = Webhook::query()->latest('id')->get()->map(fn (Webhook $w) => [
            'id' => $w->id,
            'name' => $w->name,
            'url' => $w->url,
            'events' => $w->events,
            'is_active' => $w->is_active,
            'secret_configured' => filled($w->secret_hash),
            'created_at' => $w->created_at,
        ]);

        return ApiResponse::data($rows);
    }

    public function storeWebhook(Request $request): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('settings.manage'), 403);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'url' => ['required', 'url', 'max:500'],
            'events' => ['required', 'array', 'min:1'],
            'events.*' => ['string', 'max:128'],
            'secret' => ['nullable', 'string', 'min:8', 'max:128'],
        ]);

        $plain = $data['secret'] ?? Str::random(32);
        $webhook = Webhook::query()->create([
            'name' => $data['name'],
            'url' => $data['url'],
            'events' => $data['events'],
            'secret_hash' => $this->governance->hashSecret($plain),
            'is_active' => true,
        ]);

        $this->governance->audit('integration.webhook.create', $webhook, null, [
            'name' => $webhook->name,
            'url' => $webhook->url,
        ], $request->user());

        return ApiResponse::data([
            'id' => $webhook->id,
            'name' => $webhook->name,
            'url' => $webhook->url,
            'events' => $webhook->events,
            'is_active' => $webhook->is_active,
            'secret' => $plain,
            'note' => 'Webhook signing secret shown once.',
        ], 201);
    }

    public function updateWebhook(Request $request, Webhook $webhook): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('settings.manage'), 403);
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:120'],
            'url' => ['sometimes', 'url', 'max:500'],
            'events' => ['sometimes', 'array', 'min:1'],
            'events.*' => ['string', 'max:128'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $before = $webhook->only(['name', 'url', 'events', 'is_active']);
        $webhook->fill($data)->save();
        $this->governance->audit('integration.webhook.update', $webhook, $before, $webhook->only(['name', 'url', 'events', 'is_active']), $request->user());

        return ApiResponse::data([
            'id' => $webhook->id,
            'name' => $webhook->name,
            'url' => $webhook->url,
            'events' => $webhook->events,
            'is_active' => $webhook->is_active,
            'secret_configured' => filled($webhook->secret_hash),
        ]);
    }

    public function rotateWebhookSecret(Request $request, Webhook $webhook): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('settings.manage'), 403);
        $plain = Str::random(32);
        $webhook->forceFill(['secret_hash' => $this->governance->hashSecret($plain)])->save();
        $this->governance->audit('integration.webhook.rotate_secret', $webhook, null, ['rotated' => true], $request->user());

        return ApiResponse::data([
            'id' => $webhook->id,
            'secret' => $plain,
            'note' => 'Rotated webhook secret shown once.',
        ]);
    }

    public function destroyWebhook(Request $request, Webhook $webhook): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('settings.manage'), 403);
        $before = $webhook->only(['id', 'name', 'url']);
        $webhook->delete();
        $this->governance->audit('integration.webhook.delete', $webhook, $before, null, $request->user());

        return ApiResponse::data(['deleted' => true]);
    }

    public function deliveries(Request $request): JsonResponse
    {
        $query = WebhookDelivery::query()->with('webhook:id,name')->latest('id');
        if ($webhookId = $request->query('webhook_id')) {
            $query->where('webhook_id', $webhookId);
        }
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        return ApiResponse::data(
            $query->paginate(min(max((int) $request->input('per_page', 25), 1), 100)),
        );
    }

    public function retryDelivery(Request $request, WebhookDelivery $delivery): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('settings.manage'), 403);
        abort_unless(in_array($delivery->status, ['failed', 'pending'], true), 422);

        $delivery->forceFill([
            'status' => 'pending',
            'response_code' => null,
            'delivered_at' => null,
        ])->save();

        // Mark as retried sandbox success for admin visibility without inventing external delivery.
        $delivery->forceFill([
            'status' => 'queued_retry',
        ])->save();

        $this->governance->audit('integration.webhook.retry', $delivery, null, [
            'status' => $delivery->status,
        ], $request->user());

        return ApiResponse::data($delivery);
    }

    public function integrationEvents(Request $request): JsonResponse
    {
        $query = IntegrationEvent::query()->latest('id');
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }
        if ($topic = $request->query('topic')) {
            $query->where('topic', $topic);
        }

        return ApiResponse::data(
            $query->paginate(min(max((int) $request->input('per_page', 25), 1), 100)),
        );
    }
}
