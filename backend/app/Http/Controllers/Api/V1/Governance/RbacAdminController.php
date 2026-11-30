<?php

namespace App\Http\Controllers\Api\V1\Governance;

use App\Enums\StaffRole;
use App\Http\Controllers\Controller;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use App\Services\Governance\GovernanceService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class RbacAdminController extends Controller
{
    public function __construct(
        private readonly GovernanceService $governance,
    ) {}

    public function roles(): JsonResponse
    {
        $roles = Role::query()->with('permissions:id,name,slug,group')->withCount('users')->orderBy('hierarchy_rank')->orderBy('name')->get();

        return ApiResponse::data($roles);
    }

    public function storeRole(Request $request): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('settings.manage'), 403);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'slug' => ['nullable', 'string', 'max:120', 'unique:roles,slug'],
            'description' => ['nullable', 'string', 'max:500'],
            'permission_ids' => ['sometimes', 'array'],
            'permission_ids.*' => ['integer', 'exists:permissions,id'],
        ]);

        // Prevent privilege escalation: actor cannot grant permissions they do not themselves hold.
        if (! empty($data['permission_ids'])) {
            $requestedSlugs = Permission::query()->whereIn('id', $data['permission_ids'])->pluck('slug')->all();
            foreach ($requestedSlugs as $slug) {
                abort_unless(
                    $request->user()?->hasPermission($slug),
                    403,
                    "Privilege escalation blocked: cannot grant [{$slug}].",
                );
            }
        }

        $role = Role::query()->create([
            'name' => $data['name'],
            'slug' => $data['slug'] ?? Str::slug($data['name']),
            'description' => $data['description'] ?? null,
            'guard_name' => 'web',
            'is_system' => false,
            'hierarchy_rank' => 100,
        ]);

        if (! empty($data['permission_ids'])) {
            $role->permissions()->sync($data['permission_ids']);
        }

        $this->governance->audit('rbac.role.create', $role, null, $role->only(['name', 'slug']), $request->user());

        return ApiResponse::data($role->load('permissions')->loadCount('users'), 201);
    }

    public function updateRole(Request $request, Role $role): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('settings.manage'), 403);
        abort_if($role->is_system && $role->slug === 'admin', 422, 'System Administrator role permissions are locked.');

        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:500'],
            'permission_ids' => ['sometimes', 'array'],
            'permission_ids.*' => ['integer', 'exists:permissions,id'],
        ]);

        if (! empty($data['permission_ids'])) {
            $requestedSlugs = Permission::query()->whereIn('id', $data['permission_ids'])->pluck('slug')->all();
            foreach ($requestedSlugs as $slug) {
                abort_unless(
                    $request->user()?->hasPermission($slug),
                    403,
                    "Privilege escalation blocked: cannot grant [{$slug}].",
                );
            }
        }

        $before = [
            'name' => $role->name,
            'permission_ids' => $role->permissions()->pluck('permissions.id')->all(),
        ];

        if (isset($data['name'])) {
            $role->name = $data['name'];
        }
        if (array_key_exists('description', $data)) {
            $role->description = $data['description'];
        }
        $role->save();

        if (array_key_exists('permission_ids', $data)) {
            $role->permissions()->sync($data['permission_ids'] ?? []);
        }

        $after = [
            'name' => $role->name,
            'permission_ids' => $role->permissions()->pluck('permissions.id')->all(),
        ];
        $this->governance->revise('rbac.role', $role->slug, $before, $after, $request->user());
        $this->governance->audit('rbac.role.update', $role, $before, $after, $request->user());

        return ApiResponse::data($role->fresh('permissions')->loadCount('users'));
    }

    public function destroyRole(Request $request, Role $role): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('settings.manage'), 403);
        abort_if((bool) $role->is_system, 422, 'Built-in system roles cannot be deleted.');
        abort_if($role->users()->exists(), 422, 'Unassign users from this role before deleting.');

        $before = $role->only(['id', 'slug', 'name']);
        $role->permissions()->detach();
        $role->delete();
        $this->governance->audit('rbac.role.delete', $role, $before, null, $request->user());

        return ApiResponse::data(['deleted' => true]);
    }

    public function permissions(): JsonResponse
    {
        $catalog = [];
        foreach (StaffRole::cases() as $role) {
            foreach ($role->permissions() as $perm) {
                $group = explode('.', $perm)[0] ?? 'general';
                $catalog[$perm] = [
                    'slug' => $perm,
                    'group' => $group,
                    'staff_roles' => array_values(array_unique(array_merge(
                        $catalog[$perm]['staff_roles'] ?? [],
                        [$role->value],
                    ))),
                ];
            }
        }

        $db = Permission::query()->orderBy('group')->orderBy('slug')->get();

        return ApiResponse::data([
            'runtime_staff_role_matrix' => array_values($catalog),
            'database_permissions' => $db,
            'note' => 'Runtime authorization uses StaffRole permissions. DB roles are additive scoping records.',
        ]);
    }

    public function matrix(): JsonResponse
    {
        $matrix = [];
        foreach (StaffRole::cases() as $role) {
            $matrix[$role->value] = $role->permissions();
        }

        return ApiResponse::data([
            'matrix' => $matrix,
            'default_deny' => true,
            'least_privilege' => true,
        ]);
    }

    public function preview(Request $request): JsonResponse
    {
        $data = $request->validate([
            'staff_role' => ['nullable', 'string'],
            'user_id' => ['nullable', 'integer', 'exists:users,id'],
            'resource_scope' => ['nullable', 'array'],
        ]);

        if (! empty($data['user_id'])) {
            $user = User::query()->with('roles.permissions')->findOrFail($data['user_id']);
            abort_unless($user->isStaff(), 422);

            return ApiResponse::data([
                'source' => 'user',
                'user_id' => $user->id,
                'name' => $user->name,
                'staff_role' => $user->staff_role?->value,
                'assigned_roles' => $user->roles->pluck('slug')->values(),
                'permissions' => $user->effectivePermissions(),
                'resource_scope' => $data['resource_scope'] ?? null,
                'default_deny' => true,
            ]);
        }

        $role = StaffRole::tryFrom((string) ($data['staff_role'] ?? ''));
        abort_unless($role !== null, 422, 'Provide staff_role or user_id.');

        return ApiResponse::data([
            'source' => 'staff_role',
            'staff_role' => $role->value,
            'permissions' => $role->permissions(),
            'resource_scope' => $data['resource_scope'] ?? null,
            'default_deny' => true,
        ]);
    }

    public function separationOfDuties(): JsonResponse
    {
        $conflicts = [
            [
                'pair' => ['finance.manage', 'finance.approve'],
                'rule' => 'Maker-checker: same actor must not approve own finance request.',
            ],
            [
                'pair' => ['inventory.manage', 'inventory.approve'],
                'rule' => 'Stock adjustments require a different approver.',
            ],
            [
                'pair' => ['promotions.manage', 'promotions.approve'],
                'rule' => 'Campaign creators cannot self-approve.',
            ],
            [
                'pair' => ['users.suspend', 'settings.manage'],
                'rule' => 'Offboarding and config rollback should be dual-controlled for high-risk changes.',
            ],
        ];

        return ApiResponse::data([
            'conflicts' => $conflicts,
            'enforcement' => 'Backend rejects self-approval where approval policies set forbid_self_approval.',
        ]);
    }

    public function accessReviews(Request $request): JsonResponse
    {
        $staff = User::query()
            ->where('type', \App\Enums\UserType::Staff)
            ->where('status', \App\Enums\UserStatus::Active)
            ->get(['id', 'name', 'email', 'staff_role', 'last_login_at']);

        $reviews = $staff->map(function (User $u) {
            $perms = $u->staff_role?->permissions() ?? [];

            return [
                'user_id' => $u->id,
                'name' => $u->name,
                'staff_role' => $u->staff_role?->value,
                'permission_count' => count($perms),
                'last_login_at' => $u->last_login_at,
                'review_due' => $u->last_login_at === null || $u->last_login_at->lt(now()->subDays(90)),
            ];
        });

        return ApiResponse::data([
            'generated_at' => now()->toIso8601String(),
            'reviews' => $reviews,
        ]);
    }
}
