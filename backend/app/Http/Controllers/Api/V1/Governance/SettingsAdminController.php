<?php

namespace App\Http\Controllers\Api\V1\Governance;

use App\Http\Controllers\Controller;
use App\Models\AiIncident;
use App\Models\ConfigRevision;
use App\Models\CustomerNotificationLog;
use App\Models\DataRetentionPolicy;
use App\Models\FeatureFlag;
use App\Models\FinanceApproval;
use App\Models\InventoryAdjustment;
use App\Models\NotificationTemplate;
use App\Models\Setting;
use App\Models\WebhookDelivery;
use App\Services\Governance\GovernanceService;
use App\Support\ApiResponse;
use App\Support\ImageReferenceRules;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class SettingsAdminController extends Controller
{
    public function __construct(
        private readonly GovernanceService $governance,
    ) {}

    public function index(Request $request): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('settings.manage'), 403);
        $query = Setting::query()->orderBy('group')->orderBy('key');
        if ($group = $request->query('group')) {
            $query->where('group', $group);
        }

        return ApiResponse::data($query->get());
    }

    public function upsert(Request $request): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('settings.manage'), 403);
        $data = $request->validate([
            'group' => ['required', 'string', 'max:64'],
            'key' => ['required', 'string', 'max:120'],
            'value' => ['nullable'],
            'note' => ['nullable', 'string', 'max:255'],
        ]);
        if ($data['group'] === 'store' && $data['key'] === 'logo_url'
            && ! (($data['value'] === null || is_string($data['value'])) && ImageReferenceRules::isValid($data['value']))) {
            throw ValidationException::withMessages([
                'value' => 'Logo must be an https:// URL or a storage path.',
            ]);
        }

        $setting = Setting::query()->firstOrNew([
            'group' => $data['group'],
            'key' => $data['key'],
        ]);
        $before = $setting->exists ? ['value' => $setting->value] : null;
        $setting->value = $data['value'];
        $setting->save();

        $this->governance->revise(
            'settings',
            $data['group'].'.'.$data['key'],
            $before,
            ['value' => $setting->value],
            $request->user(),
            $data['note'] ?? null,
        );
        $this->governance->audit('settings.upsert', $setting, $before, ['value' => $setting->value], $request->user());

        return ApiResponse::data($setting);
    }

    public function flags(): JsonResponse
    {
        return ApiResponse::data(FeatureFlag::query()->orderBy('key')->get());
    }

    public function updateFlag(Request $request, FeatureFlag $flag): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('settings.manage'), 403);
        $data = $request->validate([
            'enabled' => ['required', 'boolean'],
            'conditions' => ['nullable', 'array'],
            'description' => ['nullable', 'string', 'max:255'],
        ]);

        $before = $flag->only(['enabled', 'conditions', 'description']);
        $flag->fill($data)->save();
        $this->governance->revise('feature_flags', $flag->key, $before, $flag->only(['enabled', 'conditions', 'description']), $request->user());
        $this->governance->audit('settings.flag.update', $flag, $before, $flag->only(['enabled', 'conditions']), $request->user());

        return ApiResponse::data($flag);
    }

    public function templates(Request $request): JsonResponse
    {
        $query = NotificationTemplate::query()->orderBy('code')->orderBy('locale');
        if ($channel = $request->query('channel')) {
            $query->where('channel', $channel);
        }

        return ApiResponse::data($query->get());
    }

    public function upsertTemplate(Request $request): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('settings.manage'), 403);
        $data = $request->validate([
            'code' => ['required', 'string', 'max:64'],
            'channel' => ['required', 'in:mail,sms,push,in_app'],
            'locale' => ['required', 'string', 'max:16'],
            'subject' => ['nullable', 'string', 'max:255'],
            'body' => ['required', 'string'],
        ]);

        $template = NotificationTemplate::query()->firstOrNew([
            'code' => $data['code'],
            'channel' => $data['channel'],
            'locale' => $data['locale'],
        ]);
        $before = $template->exists ? $template->only(['subject', 'body']) : null;
        $template->fill($data)->save();
        $this->governance->revise('notification_templates', $template->code, $before, $template->only(['subject', 'body']), $request->user());
        $this->governance->audit('settings.template.upsert', $template, $before, $template->only(['subject', 'body']), $request->user());

        return ApiResponse::data($template);
    }

    public function retention(): JsonResponse
    {
        return ApiResponse::data(DataRetentionPolicy::query()->orderBy('code')->get());
    }

    public function upsertRetention(Request $request): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('settings.manage'), 403);
        $data = $request->validate([
            'code' => ['required', 'string', 'max:64'],
            'label' => ['required', 'string', 'max:120'],
            'resource' => ['required', 'string', 'max:64'],
            'retain_days' => ['required', 'integer', 'min:1', 'max:3650'],
            'is_active' => ['sometimes', 'boolean'],
            'rules' => ['nullable', 'array'],
        ]);

        $policy = DataRetentionPolicy::query()->firstOrNew(['code' => $data['code']]);
        $before = $policy->exists ? $policy->only(['retain_days', 'is_active', 'rules']) : null;
        $policy->fill($data)->save();
        $this->governance->revise('data_retention', $policy->code, $before, $policy->only(['retain_days', 'is_active']), $request->user());
        $this->governance->audit('settings.retention.upsert', $policy, $before, $policy->only(['retain_days', 'is_active']), $request->user());

        return ApiResponse::data($policy);
    }

    public function privacy(): JsonResponse
    {
        $settings = Setting::query()->where('group', 'privacy')->get();
        $map = $settings->pluck('value', 'key');

        return ApiResponse::data([
            'settings' => $settings,
            'controls' => [
                'marketing_consent_required' => filter_var($map->get('marketing_consent_required', true), FILTER_VALIDATE_BOOLEAN),
                'data_export_available' => filter_var($map->get('data_export_available', true), FILTER_VALIDATE_BOOLEAN),
                'right_to_erasure_manual' => filter_var($map->get('right_to_erasure_manual', true), FILTER_VALIDATE_BOOLEAN),
            ],
            'note' => 'Privacy controls reflect persisted settings; customer consent records remain in CRM.',
        ]);
    }

    public function revisions(Request $request): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('settings.manage'), 403);
        $query = ConfigRevision::query()->latest('id');
        if ($scope = $request->query('scope')) {
            $query->where('scope', $scope);
        }

        return ApiResponse::data(
            $query->paginate(min(max((int) $request->input('per_page', 25), 1), 100)),
        );
    }

    public function rollback(Request $request, ConfigRevision $revision): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('settings.manage'), 403);
        abort_if($revision->rolled_back_at !== null, 422, 'Revision already rolled back.');
        abort_unless(is_array($revision->before), 422, 'No before snapshot to restore.');

        if ($revision->scope === 'settings' && $revision->subject_key) {
            [$group, $key] = array_pad(explode('.', $revision->subject_key, 2), 2, null);
            if ($group && $key) {
                Setting::query()->updateOrCreate(
                    ['group' => $group, 'key' => $key],
                    ['value' => $revision->before['value'] ?? null],
                );
            }
        }

        if ($revision->scope === 'feature_flags' && $revision->subject_key) {
            $flag = FeatureFlag::query()->where('key', $revision->subject_key)->first();
            if ($flag) {
                $flag->fill([
                    'enabled' => (bool) ($revision->before['enabled'] ?? false),
                    'conditions' => $revision->before['conditions'] ?? null,
                    'description' => $revision->before['description'] ?? $flag->description,
                ])->save();
            }
        }

        $revision->forceFill(['rolled_back_at' => now()])->save();
        $this->governance->audit('settings.rollback', $revision, null, [
            'rolled_back_at' => $revision->rolled_back_at,
        ], $request->user());

        return ApiResponse::data($revision);
    }

    public function notificationLogs(Request $request): JsonResponse
    {
        $query = CustomerNotificationLog::query()->with('user:id,name,email')->latest('id');
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }
        if ($channel = $request->query('channel')) {
            $query->where('channel', $channel);
        }

        return ApiResponse::data($query->paginate(min(max((int) $request->input('per_page', 25), 1), 100)));
    }

    public function staffNotifications(Request $request): JsonResponse
    {
        $alerts = [];
        $user = $request->user();

        if ($user?->hasPermission('inventory.approve')) {
            $pendingAdj = InventoryAdjustment::query()->where('status', 'pending_approval')->count();
            if ($pendingAdj > 0) {
                $alerts[] = [
                    'id' => 'inv-adj',
                    'title' => "{$pendingAdj} inventory adjustment(s) awaiting approval",
                    'href' => '/commerce/inventory/adjustments',
                    'severity' => 'warning',
                ];
            }
        }
        if ($user?->hasPermission('finance.approve')) {
            $pendingFin = FinanceApproval::query()->where('status', 'pending')->count();
            if ($pendingFin > 0) {
                $alerts[] = [
                    'id' => 'fin-app',
                    'title' => "{$pendingFin} finance approval(s) pending",
                    'href' => '/finance/approvals',
                    'severity' => 'warning',
                ];
            }
        }
        if ($user?->hasPermission('ai.view') && Schema::hasTable('ai_incidents')) {
            $openAi = AiIncident::query()->where('status', 'open')->count();
            if ($openAi > 0) {
                $alerts[] = [
                    'id' => 'ai-inc',
                    'title' => "{$openAi} open AI incident(s)",
                    'href' => '/ai/incidents',
                    'severity' => 'error',
                ];
            }
        }

        return ApiResponse::data([
            'unread_count' => count($alerts),
            'items' => $alerts,
        ]);
    }

    public function health(): JsonResponse
    {
        $dbOk = false;
        try {
            DB::select('select 1');
            $dbOk = true;
        } catch (\Throwable) {
            $dbOk = false;
        }

        $cacheOk = false;
        try {
            Cache::put('shopmind_health_probe', 'ok', 10);
            $cacheOk = Cache::get('shopmind_health_probe') === 'ok';
        } catch (\Throwable) {
            $cacheOk = false;
        }

        $storageOk = false;
        try {
            $storageOk = Storage::disk('public')->exists('.') || is_writable(storage_path('app/public'));
        } catch (\Throwable) {
            $storageOk = false;
        }

        $pendingJobs = Schema::hasTable('jobs') ? DB::table('jobs')->count() : 0;
        $failedJobs = Schema::hasTable('failed_jobs') ? DB::table('failed_jobs')->count() : 0;
        $failedWebhooks = Schema::hasTable('webhook_deliveries')
            ? WebhookDelivery::query()->where('status', 'failed')->count()
            : 0;

        return ApiResponse::data([
            'app' => 'ok',
            'database' => $dbOk ? 'ok' : 'error',
            'cache' => $cacheOk ? 'ok' : 'error',
            'storage_writable' => $storageOk,
            'queue' => config('queue.default'),
            'pending_jobs' => $pendingJobs,
            'failed_jobs' => $failedJobs,
            'failed_webhook_deliveries' => $failedWebhooks,
            'mail_mailer' => config('mail.default'),
            'mail_configured' => config('mail.default') !== 'log' && filled(config('mail.mailers.smtp.host')),
            'sms_configured' => filled(config('services.sms.key')) || filled(env('SMS_PROVIDER_KEY')),
            'whatsapp_configured' => filled(config('services.whatsapp.token')) || filled(env('WHATSAPP_ACCESS_TOKEN')),
            'timezone' => config('app.timezone'),
            'currency' => config('shopmind.commerce.currency', 'BDT'),
            'checked_at' => now()->toIso8601String(),
        ]);
    }
}
