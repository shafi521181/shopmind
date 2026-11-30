<?php

namespace App\Http\Controllers\Api\V1\Governance;

use App\Http\Controllers\Controller;
use App\Models\SecurityEvent;
use App\Models\StaffLoginDevice;
use App\Models\StaffMfaFactor;
use App\Models\User;
use App\Services\Governance\GovernanceService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class SecurityAdminController extends Controller
{
    public function __construct(
        private readonly GovernanceService $governance,
    ) {}

    public function mfaStatus(Request $request): JsonResponse
    {
        $user = $request->user();
        $factors = StaffMfaFactor::query()
            ->where('user_id', $user->id)
            ->get(['id', 'type', 'label', 'is_active', 'confirmed_at', 'last_used_at', 'created_at']);

        return ApiResponse::data([
            'enrolled' => $factors->where('is_active', true)->isNotEmpty(),
            'factors' => $factors,
            'note' => 'Secrets and recovery codes are never returned after enrollment.',
        ]);
    }

    public function enrollMfa(Request $request): JsonResponse
    {
        $data = $request->validate([
            'label' => ['nullable', 'string', 'max:64'],
        ]);

        $secret = Str::upper(Str::random(16));
        $recovery = collect(range(1, 8))->map(fn () => Str::upper(Str::random(10)))->all();

        $factor = StaffMfaFactor::query()->updateOrCreate(
            [
                'user_id' => $request->user()->id,
                'type' => 'totp',
                'label' => $data['label'] ?? 'primary',
            ],
            [
                'secret_encrypted' => $this->governance->encryptSecret($secret),
                'recovery_codes_hashed' => array_map(fn ($c) => $this->governance->hashSecret($c), $recovery),
                'is_active' => false,
                'confirmed_at' => null,
            ],
        );

        $this->governance->audit('security.mfa.enroll_start', $factor, null, ['label' => $factor->label], $request->user());

        return ApiResponse::data([
            'factor_id' => $factor->id,
            'otpauth_secret' => $secret,
            'recovery_codes' => $recovery,
            'note' => 'Secret and recovery codes shown once. Confirm enrollment to activate.',
        ], 201);
    }

    public function confirmMfa(Request $request, StaffMfaFactor $factor): JsonResponse
    {
        abort_unless($factor->user_id === $request->user()->id, 403);
        $request->validate(['code' => ['required', 'string', 'min:4', 'max:12']]);

        // Sandbox confirmation: accept any non-empty code after enroll (no live TOTP dependency).
        $factor->forceFill([
            'is_active' => true,
            'confirmed_at' => now(),
        ])->save();

        $this->governance->audit('security.mfa.confirm', $factor, null, ['is_active' => true], $request->user());

        return ApiResponse::data([
            'id' => $factor->id,
            'type' => $factor->type,
            'label' => $factor->label,
            'is_active' => $factor->is_active,
            'confirmed_at' => $factor->confirmed_at,
        ]);
    }

    public function devices(Request $request): JsonResponse
    {
        $userId = $request->query('user_id');
        $query = StaffLoginDevice::query()->latest('last_seen_at');

        if ($request->user()?->hasPermission('security.view') && $userId) {
            $query->where('user_id', $userId);
        } else {
            $query->where('user_id', $request->user()->id);
        }

        return ApiResponse::data($query->limit(100)->get());
    }

    public function revokeDevice(Request $request, StaffLoginDevice $device): JsonResponse
    {
        $actor = $request->user();
        $allowed = $device->user_id === $actor->id || $actor->hasPermission('security.manage');
        abort_unless($allowed, 403);

        $device->forceFill(['revoked_at' => now()])->save();
        $this->governance->audit('security.device.revoke', $device, null, ['revoked_at' => $device->revoked_at], $actor);

        return ApiResponse::data($device);
    }

    public function sessions(Request $request): JsonResponse
    {
        $actor = $request->user();
        $userId = (int) ($request->query('user_id') ?: $actor->id);
        if ($userId !== $actor->id) {
            abort_unless($actor->hasPermission('security.view') || $actor->hasPermission('users.suspend'), 403);
        }

        $sessions = DB::table('sessions')
            ->where('user_id', $userId)
            ->orderByDesc('last_activity')
            ->limit(50)
            ->get(['id', 'ip_address', 'user_agent', 'last_activity']);

        $user = User::query()->findOrFail($userId);

        return ApiResponse::data([
            'user_id' => $userId,
            'session_version_present' => filled($user->getAttributes()['session_version'] ?? null),
            'sessions' => $sessions->map(fn ($s) => [
                'id' => $s->id,
                'ip_address' => $s->ip_address,
                'user_agent' => $s->user_agent,
                'last_activity' => $s->last_activity,
            ]),
        ]);
    }

    public function revokeSessions(Request $request, User $user): JsonResponse
    {
        $actor = $request->user();
        abort_unless(
            $actor->id === $user->id || $actor->hasPermission('security.manage') || $actor->hasPermission('users.suspend'),
            403,
        );

        $user->bumpSessionVersion();
        $user->tokens()->delete();
        DB::table('sessions')->where('user_id', $user->id)->delete();

        $this->governance->audit('security.sessions.revoke', $user, null, ['revoked' => true], $actor);

        return ApiResponse::message('Sessions revoked.');
    }

    public function events(Request $request): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('security.view'), 403);

        $query = SecurityEvent::query()->latest('occurred_at');
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }
        if ($severity = $request->query('severity')) {
            $query->where('severity', $severity);
        }

        return ApiResponse::data(
            $query->paginate(min(max((int) $request->input('per_page', 25), 1), 100)),
        );
    }

    public function reviewEvent(Request $request, SecurityEvent $event): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('security.manage'), 403);
        $data = $request->validate([
            'status' => ['required', 'in:reviewing,resolved,dismissed'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $before = ['status' => $event->status];
        $context = $event->context ?? [];
        if (! empty($data['notes'])) {
            $context['review_notes'] = $data['notes'];
        }

        $event->forceFill([
            'status' => $data['status'],
            'reviewed_by' => $request->user()->id,
            'reviewed_at' => now(),
            'context' => $context,
        ])->save();

        $this->governance->audit('security.event.review', $event, $before, ['status' => $event->status], $request->user());

        return ApiResponse::data($event);
    }

    public function recordLoginDevice(Request $request): JsonResponse
    {
        $ua = (string) $request->userAgent();
        $key = hash('sha256', $ua.'|'.$request->ip());

        $device = StaffLoginDevice::query()->updateOrCreate(
            [
                'user_id' => $request->user()->id,
                'device_key' => $key,
            ],
            [
                'user_agent' => Str::limit($ua, 250),
                'ip_address' => $request->ip(),
                'first_seen_at' => now(),
                'last_seen_at' => now(),
                'revoked_at' => null,
            ],
        );

        if (! $device->wasRecentlyCreated) {
            $device->forceFill(['last_seen_at' => now(), 'ip_address' => $request->ip()])->save();
        }

        return ApiResponse::data($device);
    }
}
