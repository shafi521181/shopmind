<?php

namespace App\Http\Controllers\Api\V1\Inventory;

use App\Http\Controllers\Controller;
use App\Models\Supplier;
use App\Services\Inventory\SupplierService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SupplierController extends Controller
{
    public function __construct(
        private readonly SupplierService $suppliers,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = Supplier::query()->withCount(['purchaseOrders', 'variants']);
        if ($q = $request->query('q')) {
            $query->where(function ($b) use ($q): void {
                $b->where('name', 'like', '%'.$q.'%')
                    ->orWhere('code', 'like', '%'.$q.'%')
                    ->orWhere('email', 'like', '%'.$q.'%')
                    ->orWhere('contact_name', 'like', '%'.$q.'%');
            });
        }
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        $sort = (string) $request->query('sort', 'name');
        $dir = strtolower((string) $request->query('dir', 'asc')) === 'desc' ? 'desc' : 'asc';
        $allowed = ['name' => 'name', 'code' => 'code', 'status' => 'status', 'created_at' => 'created_at'];
        $query->orderBy($allowed[$sort] ?? 'name', $dir)->orderBy('id');

        $perPage = min(max((int) $request->input('per_page', 25), 1), 100);
        $page = max((int) $request->input('page', 1), 1);

        return ApiResponse::data($query->paginate($perPage, ['*'], 'page', $page));
    }

    public function show(Supplier $supplier): JsonResponse
    {
        $supplier->loadCount('purchaseOrders')
            ->load([
                'variants.product:id,name,slug',
                'purchaseOrders' => fn ($q) => $q->latest('id')->limit(10),
            ]);

        return ApiResponse::data($supplier);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'code' => ['nullable', 'string', 'max:32'],
            'name' => ['required', 'string', 'max:255'],
            'contact_name' => ['nullable', 'string', 'max:120'],
            'status' => ['sometimes', 'in:active,inactive'],
            'email' => ['nullable', 'email'],
            'phone' => ['nullable', 'string', 'max:32'],
            'address' => ['nullable', 'string', 'max:512'],
            'currency_code' => ['sometimes', 'string', 'size:3'],
            'payment_terms' => ['nullable', 'string', 'max:64'],
            'internal_notes' => ['nullable', 'string', 'max:2000'],
            'meta' => ['nullable', 'array'],
        ]);

        return ApiResponse::data($this->suppliers->create($data, $request->user()), 201);
    }

    public function update(Request $request, Supplier $supplier): JsonResponse
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'contact_name' => ['nullable', 'string', 'max:120'],
            'status' => ['sometimes', 'in:active,inactive'],
            'email' => ['nullable', 'email'],
            'phone' => ['nullable', 'string', 'max:32'],
            'address' => ['nullable', 'string', 'max:512'],
            'currency_code' => ['sometimes', 'string', 'size:3'],
            'payment_terms' => ['nullable', 'string', 'max:64'],
            'internal_notes' => ['nullable', 'string', 'max:2000'],
            'meta' => ['nullable', 'array'],
        ]);

        return ApiResponse::data($this->suppliers->update($supplier, $data, $request->user()));
    }

    public function syncVariants(Request $request, Supplier $supplier): JsonResponse
    {
        $data = $request->validate([
            'variants' => ['present', 'array'],
            'variants.*.product_variant_id' => ['required', 'integer', 'exists:product_variants,id'],
            'variants.*.supplier_sku' => ['nullable', 'string', 'max:64'],
            'variants.*.unit_cost_amount_minor' => ['nullable', 'integer', 'min:0'],
            'variants.*.lead_time_days' => ['nullable', 'integer', 'min:0', 'max:3650'],
            'variants.*.is_preferred' => ['sometimes', 'boolean'],
        ]);

        return ApiResponse::data($this->suppliers->syncVariants($supplier, $data['variants'], $request->user()));
    }
}
