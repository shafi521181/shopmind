<?php

namespace App\Http\Controllers\Api\V1\Crm;

use App\Enums\UserType;
use App\Http\Controllers\Controller;
use App\Http\Resources\Crm\AdminCustomerListResource;
use App\Models\Address;
use App\Models\CustomerNote;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Services\Crm\ConsentService;
use App\Services\Crm\Customer360Service;
use App\Services\Crm\CustomerProfileService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CustomerCrmController extends Controller
{
    public function __construct(
        private readonly CustomerProfileService $profiles,
        private readonly Customer360Service $customer360,
        private readonly ConsentService $consent,
        private readonly AuditLogger $audit,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = User::query()
            ->where('type', UserType::Customer)
            ->with('profile')
            ->withCount('orders');

        if ($q = $request->query('q')) {
            $query->where(function ($builder) use ($q): void {
                $builder->where('email', 'like', '%'.$q.'%')
                    ->orWhere('name', 'like', '%'.$q.'%')
                    ->orWhere('phone', 'like', '%'.$q.'%')
                    ->orWhereHas('profile', function ($profile) use ($q): void {
                        $profile->where('display_name', 'like', '%'.$q.'%');
                    });
            });
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        if ($stage = $request->query('lifecycle_stage')) {
            $query->whereHas('profile', fn ($p) => $p->where('lifecycle_stage', $stage));
        }

        if ($from = $request->query('registered_from')) {
            $query->whereDate('created_at', '>=', $from);
        }
        if ($to = $request->query('registered_to')) {
            $query->whereDate('created_at', '<=', $to);
        }

        $sort = (string) $request->query('sort', 'id');
        $dir = strtolower((string) $request->query('dir', 'desc')) === 'asc' ? 'asc' : 'desc';
        $allowed = [
            'id' => 'id',
            'name' => 'name',
            'email' => 'email',
            'status' => 'status',
            'created_at' => 'created_at',
            'updated_at' => 'updated_at',
        ];
        $column = $allowed[$sort] ?? 'id';
        $query->orderBy($column, $dir)->orderByDesc('id');

        $perPage = min(max((int) $request->input('per_page', 25), 1), 100);
        $page = max((int) $request->input('page', 1), 1);

        return ApiResponse::data(AdminCustomerListResource::collection($query->paginate($perPage, ['*'], 'page', $page)));
    }

    public function export(Request $request): JsonResponse
    {
        $query = User::query()
            ->where('type', UserType::Customer)
            ->with('profile')
            ->withCount('orders')
            ->latest('id');

        if ($stage = $request->query('lifecycle_stage')) {
            $query->whereHas('profile', fn ($p) => $p->where('lifecycle_stage', $stage));
        }
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        $rows = $query->limit(1000)->get();
        $this->audit->record('crm.customers.exported', $request->user(), null, ['count' => $rows->count()], $request->user(), $request->ip());

        return ApiResponse::data(AdminCustomerListResource::collection($rows));
    }

    public function summary(Request $request): JsonResponse
    {
        $base = User::query()->where('type', UserType::Customer);

        return ApiResponse::data([
            'total' => (clone $base)->count(),
            'active' => (clone $base)->whereHas('profile', fn ($p) => $p->where('lifecycle_stage', 'active'))->count(),
            'vip' => (clone $base)->whereHas('profile', fn ($p) => $p->where('lifecycle_stage', 'vip'))->count(),
            'lead' => (clone $base)->whereHas('profile', fn ($p) => $p->where('lifecycle_stage', 'lead'))->count(),
        ]);
    }

    public function show360(User $user): JsonResponse
    {
        $this->assertCustomer($user);

        return ApiResponse::data($this->customer360->aggregate($user));
    }

    public function updateProfile(Request $request, User $user): JsonResponse
    {
        $this->assertCustomer($user);

        $data = $request->validate([
            'display_name' => ['nullable', 'string', 'max:120'],
            'locale' => ['nullable', 'string', 'max:16'],
            'preferred_currency' => ['nullable', 'string', 'size:3'],
            'preferences' => ['nullable', 'array'],
            'tags' => ['nullable', 'array'],
            'tags.*' => ['string', 'max:64'],
        ]);

        return ApiResponse::data($this->profiles->update($user, $data));
    }

    public function setLifecycle(Request $request, User $user): JsonResponse
    {
        $this->assertCustomer($user);

        $data = $request->validate([
            'lifecycle_stage' => ['required', 'string', 'in:lead,active,at_risk,churned,vip'],
        ]);

        return ApiResponse::data($this->profiles->setLifecycle($user, $data['lifecycle_stage'], $request->user()));
    }

    public function setAccountStatus(Request $request, User $user): JsonResponse
    {
        $this->assertCustomer($user);
        abort_unless($request->user()?->hasPermission('crm.manage'), 403);

        $data = $request->validate([
            'status' => ['required', 'in:active,suspended'],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        $before = $user->status instanceof \BackedEnum ? $user->status->value : $user->status;
        if ($data['status'] === 'suspended') {
            $user->suspend($data['reason'] ?? 'Suspended by staff');
        } else {
            $user->activate();
        }

        $this->audit->record(
            'crm.customer.status_changed',
            $user,
            ['status' => $before],
            ['status' => $data['status'], 'reason' => $data['reason'] ?? null],
            $request->user(),
            $request->ip(),
        );

        return ApiResponse::data([
            'id' => $user->id,
            'status' => $data['status'],
        ]);
    }

    public function addNote(Request $request, User $user): JsonResponse
    {
        $this->assertCustomer($user);

        $data = $request->validate([
            'note' => ['required', 'string', 'max:2000'],
            'is_pinned' => ['nullable', 'boolean'],
        ]);

        $note = CustomerNote::query()->create([
            'user_id' => $user->id,
            'author_id' => $request->user()?->id,
            'note' => trim($data['note']),
            'is_pinned' => (bool) ($data['is_pinned'] ?? false),
        ]);

        $this->audit->record('crm.customer.note_added', $user, null, ['note_id' => $note->id], $request->user(), $request->ip());

        return ApiResponse::data([
            'id' => $note->id,
            'note' => $note->note,
            'is_pinned' => (bool) $note->is_pinned,
            'author' => $request->user() ? ['id' => $request->user()->id, 'name' => $request->user()->name] : null,
            'created_at' => optional($note->created_at)?->toIso8601String(),
        ], 201);
    }

    public function storeAddress(Request $request, User $user): JsonResponse
    {
        $this->assertCustomer($user);

        $data = $request->validate([
            'label' => ['nullable', 'string', 'max:64'],
            'name' => ['required', 'string', 'max:120'],
            'phone' => ['required', 'string', 'max:32'],
            'line1' => ['required', 'string', 'max:255'],
            'line2' => ['nullable', 'string', 'max:255'],
            'area' => ['nullable', 'string', 'max:120'],
            'district' => ['required', 'string', 'max:120'],
            'division' => ['required', 'string', 'max:120'],
            'postal_code' => ['nullable', 'string', 'max:32'],
            'country_code' => ['nullable', 'string', 'size:2'],
            'is_default_shipping' => ['nullable', 'boolean'],
            'is_default_billing' => ['nullable', 'boolean'],
        ]);

        if (! empty($data['is_default_shipping'])) {
            $user->addresses()->update(['is_default_shipping' => false]);
        }
        if (! empty($data['is_default_billing'])) {
            $user->addresses()->update(['is_default_billing' => false]);
        }

        $address = $user->addresses()->create(array_merge($data, [
            'country_code' => strtoupper($data['country_code'] ?? 'BD'),
        ]));

        $this->audit->record('crm.customer.address_created', $user, null, ['address_id' => $address->id], $request->user(), $request->ip());

        return ApiResponse::data($address, 201);
    }

    public function updateAddress(Request $request, User $user, Address $address): JsonResponse
    {
        $this->assertCustomer($user);
        abort_unless((int) $address->user_id === (int) $user->id, 404);

        $data = $request->validate([
            'label' => ['nullable', 'string', 'max:64'],
            'name' => ['sometimes', 'string', 'max:120'],
            'phone' => ['sometimes', 'string', 'max:32'],
            'line1' => ['sometimes', 'string', 'max:255'],
            'line2' => ['nullable', 'string', 'max:255'],
            'area' => ['nullable', 'string', 'max:120'],
            'district' => ['sometimes', 'string', 'max:120'],
            'division' => ['sometimes', 'string', 'max:120'],
            'postal_code' => ['nullable', 'string', 'max:32'],
            'is_default_shipping' => ['nullable', 'boolean'],
            'is_default_billing' => ['nullable', 'boolean'],
        ]);

        if (! empty($data['is_default_shipping'])) {
            $user->addresses()->where('id', '!=', $address->id)->update(['is_default_shipping' => false]);
        }
        if (! empty($data['is_default_billing'])) {
            $user->addresses()->where('id', '!=', $address->id)->update(['is_default_billing' => false]);
        }

        $address->fill($data)->save();

        return ApiResponse::data($address->fresh());
    }

    public function deleteAddress(Request $request, User $user, Address $address): JsonResponse
    {
        $this->assertCustomer($user);
        abort_unless((int) $address->user_id === (int) $user->id, 404);
        $address->delete();

        $this->audit->record('crm.customer.address_deleted', $user, null, ['address_id' => $address->id], $request->user(), $request->ip());

        return ApiResponse::data(['deleted' => true]);
    }

    public function consents(User $user): JsonResponse
    {
        $this->assertCustomer($user);

        return ApiResponse::data($this->consent->preferences($user));
    }

    public function recordConsent(Request $request, User $user): JsonResponse
    {
        $this->assertCustomer($user);

        $data = $request->validate([
            'purpose' => ['required', 'string', 'max:64'],
            'status' => ['required', 'in:granted,revoked'],
            'source' => ['nullable', 'string', 'max:64'],
            'policy_version' => ['nullable', 'string', 'max:32'],
        ]);

        $record = $this->consent->record(
            $user,
            $data['purpose'],
            $data['status'],
            $data['source'] ?? 'admin',
            $data['policy_version'] ?? null,
        );

        return ApiResponse::data($record, 201);
    }

    public function myProfile(Request $request): JsonResponse
    {
        return ApiResponse::data($this->profiles->ensure($request->user()));
    }

    /**
     * Customer self-service account (name/phone + CRM display name).
     * Never exposes another user's profile.
     */
    public function myAccount(Request $request): JsonResponse
    {
        $user = $request->user();
        $this->assertCustomer($user);
        $profile = $this->profiles->ensure($user);

        return ApiResponse::data([
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'type' => $user->type instanceof \BackedEnum ? $user->type->value : $user->type,
            'profile' => $profile,
        ]);
    }

    public function updateMyAccount(Request $request): JsonResponse
    {
        $user = $request->user();
        $this->assertCustomer($user);

        $data = $request->validate([
            'name' => ['sometimes', 'string', 'min:2', 'max:120'],
            'phone' => ['nullable', 'string', 'max:32'],
            'display_name' => ['nullable', 'string', 'max:120'],
        ]);

        if (array_key_exists('name', $data)) {
            $user->name = trim((string) $data['name']);
        }
        if (array_key_exists('phone', $data)) {
            $user->phone = $data['phone'] !== null ? trim((string) $data['phone']) : null;
        }
        $user->save();

        $profilePayload = [];
        if (array_key_exists('display_name', $data) && $data['display_name'] !== null) {
            $profilePayload['display_name'] = trim((string) $data['display_name']);
        } elseif (array_key_exists('name', $data)) {
            $profilePayload['display_name'] = $user->name;
        }
        $profile = $profilePayload === []
            ? $this->profiles->ensure($user)
            : $this->profiles->update($user, $profilePayload);

        return ApiResponse::data([
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'type' => $user->type instanceof \BackedEnum ? $user->type->value : $user->type,
            'profile' => $profile,
        ]);
    }

    public function myAddresses(Request $request): JsonResponse
    {
        $user = $request->user();
        $this->assertCustomer($user);

        $addresses = $user->addresses()
            ->orderByDesc('is_default_shipping')
            ->orderByDesc('id')
            ->get();

        return ApiResponse::data($addresses);
    }

    public function storeMyAddress(Request $request): JsonResponse
    {
        return $this->storeAddress($request, $request->user());
    }

    public function updateMyAddress(Request $request, Address $address): JsonResponse
    {
        return $this->updateAddress($request, $request->user(), $address);
    }

    public function deleteMyAddress(Request $request, Address $address): JsonResponse
    {
        return $this->deleteAddress($request, $request->user(), $address);
    }

    public function myConsents(Request $request): JsonResponse
    {
        return ApiResponse::data($this->consent->preferences($request->user()));
    }

    public function updateMyConsent(Request $request): JsonResponse
    {
        $data = $request->validate([
            'purpose' => ['required', 'string', 'max:64'],
            'status' => ['required', 'in:granted,revoked'],
            'policy_version' => ['nullable', 'string', 'max:32'],
        ]);

        return ApiResponse::data($this->consent->record(
            $request->user(),
            $data['purpose'],
            $data['status'],
            'customer_self_serve',
            $data['policy_version'] ?? null,
        ), 201);
    }

    private function assertCustomer(User $user): void
    {
        abort_unless($user->isCustomer(), 404, 'Customer not found.');
    }
}
