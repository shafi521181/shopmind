<?php

namespace App\Services\B2b;

use App\Exceptions\DomainException;
use App\Models\Company;
use App\Models\CompanyContact;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Services\Finance\CreditLimitService;
use Illuminate\Support\Str;

class CompanyService
{
    public function __construct(
        private readonly AuditLogger $audit,
        private readonly CreditLimitService $credit,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data, ?User $actor = null): Company
    {
        $slug = $data['slug'] ?? Str::slug($data['name']);
        if (Company::query()->where('slug', $slug)->exists()) {
            $slug .= '-'.Str::lower(Str::random(4));
        }

        $company = Company::query()->create([
            'name' => $data['name'],
            'slug' => $slug,
            'status' => $data['status'] ?? 'active',
            'tax_id' => $data['tax_id'] ?? null,
            'billing_email' => $data['billing_email'] ?? null,
            'currency_code' => $data['currency_code'] ?? 'BDT',
            'credit_limit_amount_minor' => (int) ($data['credit_limit_amount_minor'] ?? 0),
            'credit_used_amount_minor' => 0,
            'payment_terms_days' => (int) ($data['payment_terms_days'] ?? 30),
            'account_manager_id' => $data['account_manager_id'] ?? $actor?->id,
            'default_price_list_id' => $data['default_price_list_id'] ?? null,
            'meta' => $data['meta'] ?? null,
        ]);

        $this->audit->record('b2b.company.created', $company, null, $company->toArray(), $actor);

        return $company->fresh(['contacts', 'defaultPriceList']);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(Company $company, array $data, ?User $actor = null): Company
    {
        $before = $company->toArray();
        $company->fill(collect($data)->only([
            'name', 'status', 'tax_id', 'billing_email', 'currency_code',
            'payment_terms_days', 'account_manager_id', 'default_price_list_id', 'meta',
        ])->all());
        $company->save();

        if (array_key_exists('credit_limit_amount_minor', $data)) {
            $this->credit->setLimit($company, (int) $data['credit_limit_amount_minor']);
        }

        $this->audit->record('b2b.company.updated', $company, $before, $company->fresh()->toArray(), $actor);

        return $company->fresh(['contacts', 'defaultPriceList']);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function addContact(Company $company, array $data): CompanyContact
    {
        if (! empty($data['is_primary'])) {
            $company->contacts()->update(['is_primary' => false]);
        }

        return CompanyContact::query()->create([
            'company_id' => $company->id,
            'user_id' => $data['user_id'] ?? null,
            'name' => $data['name'],
            'email' => $data['email'],
            'phone' => $data['phone'] ?? null,
            'role_title' => $data['role_title'] ?? null,
            'is_primary' => (bool) ($data['is_primary'] ?? false),
        ]);
    }

    public function assertActive(Company $company): void
    {
        if ($company->status !== 'active') {
            throw new DomainException('Company account is not active.', 422, 'company_inactive');
        }
    }

    /**
     * Approved B2B buyer: linked company contact on an active company.
     * Guests / unlinked retail users return null (catalog pricing).
     */
    public function eligibleCompanyForUser(?User $user): ?Company
    {
        if (! $user || $user->isStaff()) {
            return null;
        }

        $contact = CompanyContact::query()
            ->where('user_id', $user->id)
            ->whereHas('company', fn ($q) => $q->where('status', 'active'))
            ->with('company')
            ->latest('id')
            ->first();

        return $contact?->company;
    }
}
