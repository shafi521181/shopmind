<?php

namespace App\Http\Controllers\Api\V1\Governance;

use App\Enums\StaffRole;
use App\Enums\UserStatus;
use App\Enums\UserType;
use App\Http\Controllers\Controller;
use App\Models\Department;
use App\Models\StaffInvitation;
use App\Models\Team;
use App\Models\User;
use App\Services\Governance\GovernanceService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class StaffUserController extends Controller
{
    public function __construct(
        private readonly GovernanceService $governance,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = User::query()
            ->where('type', UserType::Staff)
            ->with(['teams:id,name,slug', 'roles:id,name,slug'])
            ->latest('id');

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }
        if ($role = $request->query('staff_role')) {
            $query->where('staff_role', $role);
        }
        if ($q = $request->query('q')) {
            $query->where(function ($builder) use ($q): void {
                $builder->where('name', 'like', "%{$q}%")
                    ->orWhere('email', 'like', "%{$q}%");
            });
        }

        $rows = $query->paginate(min(max((int) $request->input('per_page', 25), 1), 100));
        $rows->getCollection()->transform(fn (User $u) => $this->serializeStaff($u, $request->user()));

        return ApiResponse::data($rows);
    }

    public function show(Request $request, User $user): JsonResponse
    {
        abort_unless($user->isStaff(), 404);
        Gate::authorize('view', $user);
        $user->load(['teams', 'roles.permissions']);

        $payload = $this->serializeStaff($user, $request->user(), detailed: true);
        if ($request->user()?->hasPermission('audit.view')) {
            $payload['recent_activity'] = \App\Models\AuditEvent::query()
                ->where('actor_user_id', $user->id)
                ->latest('occurred_at')
                ->limit(15)
                ->get(['id', 'action', 'subject_type', 'subject_id', 'occurred_at', 'ip']);
        }

        return ApiResponse::data($payload);
    }

    public function invite(Request $request): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('users.suspend'), 403);

        $data = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'name' => ['nullable', 'string', 'max:120'],
            'staff_role' => ['required', Rule::enum(StaffRole::class)],
            'team_id' => ['nullable', 'exists:teams,id'],
            'department_id' => ['nullable', 'exists:departments,id'],
        ]);

        if ($data['staff_role'] === StaffRole::Admin->value) {
            abort_unless(
                $request->user()?->staff_role === StaffRole::Admin,
                403,
                'Only an administrator may invite another administrator.',
            );
        }

        $email = strtolower($data['email']);
        abort_if(User::query()->where('email', $email)->exists(), 422, 'An account with this email already exists.');
        abort_if(
            StaffInvitation::query()->where('email', $email)->where('status', 'pending')->exists(),
            422,
            'A pending invitation already exists for this email.',
        );

        $token = Str::random(48);
        $invite = StaffInvitation::query()->create([
            'email' => $email,
            'name' => $data['name'] ?? null,
            'staff_role' => $data['staff_role'],
            'team_id' => $data['team_id'] ?? null,
            'department_id' => $data['department_id'] ?? null,
            'token_hash' => hash('sha256', $token),
            'status' => 'pending',
            'invited_by' => $request->user()->id,
            'expires_at' => now()->addDays(7),
        ]);

        $this->governance->audit('staff.invite', $invite, null, [
            'email' => $this->governance->maskEmail($invite->email),
            'staff_role' => $invite->staff_role,
        ], $request->user());

        return ApiResponse::data([
            'invitation' => $this->serializeInvite($invite),
            'invite_token' => $token,
            'note' => 'Invite token shown once. Deliver out-of-band; never store plaintext.',
        ], 201);
    }

    public function listInvitations(Request $request): JsonResponse
    {
        $query = StaffInvitation::query()->with(['team:id,name', 'department:id,name'])->latest('id');
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        return ApiResponse::data(
            $query->paginate(min(max((int) $request->input('per_page', 25), 1), 100))
                ->through(fn (StaffInvitation $i) => $this->serializeInvite($i)),
        );
    }

    public function revokeInvitation(Request $request, StaffInvitation $invitation): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('users.suspend'), 403);
        abort_unless($invitation->status === 'pending', 422, 'Only pending invitations can be revoked.');

        $before = ['status' => $invitation->status];
        $invitation->update(['status' => 'revoked']);
        $this->governance->audit('staff.invite.revoke', $invitation, $before, ['status' => 'revoked'], $request->user());

        return ApiResponse::data($this->serializeInvite($invitation->fresh()));
    }

    public function acceptInvitation(Request $request): JsonResponse
    {
        $data = $request->validate([
            'token' => ['required', 'string'],
            'name' => ['required', 'string', 'max:120'],
            'password' => ['required', 'string', 'min:8', 'max:128'],
        ]);

        $invite = StaffInvitation::query()
            ->where('token_hash', hash('sha256', $data['token']))
            ->where('status', 'pending')
            ->firstOrFail();

        abort_if($invite->expires_at->isPast(), 422, 'Invitation expired.');

        $user = User::query()->create([
            'type' => UserType::Staff,
            'status' => UserStatus::Active,
            'staff_role' => $invite->staff_role,
            'name' => $data['name'],
            'email' => $invite->email,
            'password' => $data['password'],
            'email_verified_at' => now(),
        ]);

        if ($invite->team_id) {
            $user->teams()->syncWithoutDetaching([$invite->team_id => ['membership_role' => 'member']]);
        }
        $matchingRole = \App\Models\Role::query()->where('slug', $invite->staff_role)->first();
        if ($matchingRole) {
            $user->roles()->syncWithoutDetaching([$matchingRole->id]);
        }

        $invite->update(['status' => 'accepted', 'accepted_at' => now()]);
        $this->governance->audit('staff.invite.accept', $user, null, ['email' => $this->governance->maskEmail($user->email)], $user);

        return ApiResponse::data($this->serializeStaff($user->fresh(), $user), 201);
    }

    public function update(Request $request, User $user): JsonResponse
    {
        abort_unless($user->isStaff(), 404);
        abort_unless($request->user()?->hasPermission('users.suspend'), 403);

        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:120'],
            'staff_role' => ['sometimes', Rule::enum(StaffRole::class)],
            'team_ids' => ['sometimes', 'array'],
            'team_ids.*' => ['integer', 'exists:teams,id'],
            'role_ids' => ['sometimes', 'array'],
            'role_ids.*' => ['integer', 'exists:roles,id'],
        ]);

        if (isset($data['staff_role'])) {
            abort_if(
                (int) $request->user()->id === (int) $user->id && $data['staff_role'] !== $user->staff_role?->value,
                422,
                'You cannot change your own staff role.',
            );

            if ($data['staff_role'] === StaffRole::Admin->value) {
                abort_unless(
                    $request->user()?->staff_role === StaffRole::Admin,
                    403,
                    'Only an administrator may assign the admin role.',
                );
            }

            if ($user->staff_role === StaffRole::Admin && $data['staff_role'] !== StaffRole::Admin->value) {
                $activeAdmins = User::query()
                    ->where('type', UserType::Staff)
                    ->where('staff_role', StaffRole::Admin)
                    ->where('status', UserStatus::Active)
                    ->count();
                abort_if($activeAdmins <= 1, 422, 'Cannot demote the last active administrator.');
            }
        }

        $before = $user->only(['name', 'staff_role']);
        if (isset($data['name'])) {
            $user->name = $data['name'];
        }
        if (isset($data['staff_role'])) {
            $user->staff_role = $data['staff_role'];
        }
        $user->save();

        if (array_key_exists('team_ids', $data)) {
            $sync = [];
            foreach ($data['team_ids'] as $teamId) {
                $sync[$teamId] = ['membership_role' => 'member'];
            }
            $user->teams()->sync($sync);
        }

        if (array_key_exists('role_ids', $data)) {
            $roles = \App\Models\Role::query()->with('permissions:id,slug')->whereIn('id', $data['role_ids'])->get();
            foreach ($roles as $r) {
                foreach ($r->permissions as $p) {
                    abort_unless(
                        $request->user()?->hasPermission($p->slug),
                        403,
                        "Privilege escalation blocked: cannot assign role with [{$p->slug}].",
                    );
                }
            }
            $user->roles()->sync($data['role_ids']);
        }

        $this->governance->audit('staff.update', $user, $before, $user->only(['name', 'staff_role']), $request->user());

        return ApiResponse::data($this->serializeStaff($user->fresh(['teams', 'roles.permissions']), $request->user(), detailed: true));
    }

    public function suspend(Request $request, User $user): JsonResponse
    {
        abort_unless($user->isStaff(), 404);
        Gate::authorize('suspend', $user);

        if ($user->staff_role === StaffRole::Admin && $user->status === UserStatus::Active) {
            $activeAdmins = User::query()
                ->where('type', UserType::Staff)
                ->where('staff_role', StaffRole::Admin)
                ->where('status', UserStatus::Active)
                ->count();
            abort_if($activeAdmins <= 1, 422, 'Cannot suspend the last active administrator.');
        }

        $data = $request->validate([
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        $before = ['status' => $user->status?->value];
        $user->suspend($data['reason'] ?? 'Offboarded by admin');
        $user->tokens()->delete();

        $this->governance->audit('staff.suspend', $user, $before, [
            'status' => $user->status?->value,
            'reason' => $data['reason'] ?? null,
        ], $request->user());

        return ApiResponse::data($this->serializeStaff($user->fresh(), $request->user()));
    }

    public function activate(Request $request, User $user): JsonResponse
    {
        abort_unless($user->isStaff(), 404);
        abort_unless($request->user()?->hasPermission('users.suspend'), 403);
        abort_if($request->user()->id === $user->id, 422, 'Cannot self-activate via this endpoint.');

        $before = ['status' => $user->status?->value];
        $user->activate();
        $this->governance->audit('staff.activate', $user, $before, ['status' => $user->status?->value], $request->user());

        return ApiResponse::data($this->serializeStaff($user->fresh(), $request->user()));
    }

    public function departments(): JsonResponse
    {
        return ApiResponse::data(Department::query()->orderBy('name')->get());
    }

    public function storeDepartment(Request $request): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('settings.manage'), 403);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'slug' => ['nullable', 'string', 'max:120', 'unique:departments,slug'],
        ]);
        $dept = Department::query()->create([
            'name' => $data['name'],
            'slug' => $data['slug'] ?? Str::slug($data['name']),
            'status' => 'active',
        ]);

        return ApiResponse::data($dept, 201);
    }

    public function teams(Request $request): JsonResponse
    {
        $mask = ! $request->user()?->hasPermission('users.suspend');
        $teams = Team::query()->with(['department:id,name', 'users:id,name,email'])->orderBy('name')->get();
        if ($mask) {
            $teams->each(function (Team $team): void {
                $team->users->each(function (User $u): void {
                    $u->email = $this->governance->maskEmail($u->email);
                });
            });
        }

        return ApiResponse::data($teams);
    }

    public function storeTeam(Request $request): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('settings.manage'), 403);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'slug' => ['nullable', 'string', 'max:120', 'unique:teams,slug'],
            'department_id' => ['nullable', 'exists:departments,id'],
        ]);
        $team = Team::query()->create([
            'name' => $data['name'],
            'slug' => $data['slug'] ?? Str::slug($data['name']),
            'status' => 'active',
            'department_id' => $data['department_id'] ?? null,
        ]);

        return ApiResponse::data($team->load('department'), 201);
    }

    private function serializeStaff(User $user, ?User $viewer, bool $detailed = false): array
    {
        $mask = ! $viewer?->hasPermission('users.suspend');
        $payload = [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $mask ? $this->governance->maskEmail($user->email) : $user->email,
            'staff_role' => $user->staff_role?->value,
            'status' => $user->status?->value,
            'last_login_at' => $user->last_login_at,
            'suspended_at' => $user->suspended_at,
            'teams' => $user->relationLoaded('teams')
                ? $user->teams->map(fn (Team $t) => ['id' => $t->id, 'name' => $t->name, 'slug' => $t->slug])
                : [],
            'roles' => $user->relationLoaded('roles')
                ? $user->roles->map(fn ($r) => [
                    'id' => $r->id,
                    'name' => $r->name,
                    'slug' => $r->slug,
                    'permissions' => $r->relationLoaded('permissions')
                        ? $r->permissions->pluck('slug')
                        : [],
                ])
                : [],
        ];

        if ($detailed) {
            $payload['permissions'] = $user->effectivePermissions();
            $payload['suspension_reason'] = $viewer?->hasPermission('users.suspend')
                ? $user->suspension_reason
                : null;
        }

        return $payload;
    }

    private function serializeInvite(StaffInvitation $invite): array
    {
        return [
            'id' => $invite->id,
            'email' => $this->governance->maskEmail($invite->email),
            'name' => $invite->name,
            'staff_role' => $invite->staff_role,
            'status' => $invite->status,
            'team' => $invite->relationLoaded('team') && $invite->team
                ? ['id' => $invite->team->id, 'name' => $invite->team->name]
                : null,
            'department' => $invite->relationLoaded('department') && $invite->department
                ? ['id' => $invite->department->id, 'name' => $invite->department->name]
                : null,
            'expires_at' => $invite->expires_at,
            'accepted_at' => $invite->accepted_at,
            'created_at' => $invite->created_at,
        ];
    }
}
