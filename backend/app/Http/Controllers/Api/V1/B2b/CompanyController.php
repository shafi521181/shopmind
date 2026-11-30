<?php

namespace App\Http\Controllers\Api\V1\B2b;

use App\Http\Controllers\Controller;
use App\Models\Company;
use App\Services\B2b\CompanyService;
use App\Services\Finance\CreditLimitService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CompanyController extends Controller
{
    public function __construct(
        private readonly CompanyService $companies,
        private readonly CreditLimitService $credit,
    ) {}

    public function index(): JsonResponse
    {
        return ApiResponse::data(Company::query()->with('contacts')->latest('id')->limit(100)->get());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:180'],
            'slug' => ['nullable', 'string', 'max:180'],
            'tax_id' => ['nullable', 'string', 'max:64'],
            'billing_email' => ['nullable', 'email'],
            'currency_code' => ['nullable', 'string', 'size:3'],
            'credit_limit_amount_minor' => ['nullable', 'integer', 'min:0'],
            'payment_terms_days' => ['nullable', 'integer', 'min:0'],
            'default_price_list_id' => ['nullable', 'integer', 'exists:corporate_price_lists,id'],
            'account_manager_id' => ['nullable', 'integer', 'exists:users,id'],
            'meta' => ['nullable', 'array'],
        ]);

        return ApiResponse::data($this->companies->create($data, $request->user()), 201);
    }

    public function show(Company $company): JsonResponse
    {
        return ApiResponse::data($company->load(['contacts', 'defaultPriceList', 'contracts']));
    }

    public function update(Request $request, Company $company): JsonResponse
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:180'],
            'status' => ['sometimes', 'string', 'in:active,suspended,closed'],
            'tax_id' => ['nullable', 'string', 'max:64'],
            'billing_email' => ['nullable', 'email'],
            'currency_code' => ['nullable', 'string', 'size:3'],
            'credit_limit_amount_minor' => ['nullable', 'integer', 'min:0'],
            'payment_terms_days' => ['nullable', 'integer', 'min:0'],
            'default_price_list_id' => ['nullable', 'integer', 'exists:corporate_price_lists,id'],
            'account_manager_id' => ['nullable', 'integer', 'exists:users,id'],
            'meta' => ['nullable', 'array'],
        ]);

        return ApiResponse::data($this->companies->update($company, $data, $request->user()));
    }

    public function addContact(Request $request, Company $company): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email'],
            'phone' => ['nullable', 'string', 'max:32'],
            'role_title' => ['nullable', 'string', 'max:120'],
            'user_id' => ['nullable', 'integer', 'exists:users,id'],
            'is_primary' => ['nullable', 'boolean'],
        ]);

        return ApiResponse::data($this->companies->addContact($company, $data), 201);
    }

    public function setCreditLimit(Request $request, Company $company): JsonResponse
    {
        $data = $request->validate([
            'credit_limit_amount_minor' => ['required', 'integer', 'min:0'],
        ]);

        return ApiResponse::data($this->credit->setLimit($company, (int) $data['credit_limit_amount_minor']));
    }
}
