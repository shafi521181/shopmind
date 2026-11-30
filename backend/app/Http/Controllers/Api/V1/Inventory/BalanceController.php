<?php

namespace App\Http\Controllers\Api\V1\Inventory;

use App\Http\Controllers\Controller;
use App\Http\Resources\Inventory\InventoryBalanceResource;
use App\Models\InventoryBalance;
use App\Models\ProductVariant;
use App\Services\Audit\AuditLogger;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BalanceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = InventoryBalance::query()->with(['warehouse:id,code,name', 'variant.product:id,name,slug']);

        if ($request->filled('warehouse_id')) {
            $query->where('warehouse_id', $request->integer('warehouse_id'));
        }
        if ($request->filled('product_variant_id')) {
            $query->where('product_variant_id', $request->integer('product_variant_id'));
        }
        if ($q = $request->query('q')) {
            $query->whereHas('variant', function ($v) use ($q): void {
                $v->where('sku', 'like', '%'.$q.'%')
                    ->orWhere('name', 'like', '%'.$q.'%')
                    ->orWhereHas('product', fn ($p) => $p->where('name', 'like', '%'.$q.'%'));
            });
        }
        if ($request->boolean('low_stock')) {
            $query->whereRaw('(on_hand - reserved) <= COALESCE(reorder_point, 0)');
        }
        if ($status = $request->query('stock_status')) {
            if ($status === 'out_of_stock') {
                $query->whereRaw('(on_hand - reserved) <= 0');
            } elseif ($status === 'low_stock') {
                $query->whereRaw('(on_hand - reserved) > 0 AND (on_hand - reserved) <= GREATEST(COALESCE(reorder_point, 5), 1)');
            } elseif ($status === 'in_stock') {
                $query->whereRaw('(on_hand - reserved) > 0');
            }
        }

        $sort = (string) $request->query('sort', 'id');
        $dir = strtolower((string) $request->query('dir', 'desc')) === 'asc' ? 'asc' : 'desc';
        $allowed = ['id' => 'id', 'on_hand' => 'on_hand', 'reserved' => 'reserved', 'updated_at' => 'updated_at'];
        $query->orderBy($allowed[$sort] ?? 'id', $dir)->orderByDesc('id');

        $perPage = min(max((int) $request->input('per_page', 25), 1), 100);
        $page = max((int) $request->input('page', 1), 1);

        return ApiResponse::data(InventoryBalanceResource::collection($query->paginate($perPage, ['*'], 'page', $page)));
    }

    public function export(Request $request, AuditLogger $audit): JsonResponse
    {
        $query = InventoryBalance::query()->with(['warehouse:id,code,name', 'variant.product:id,name,slug'])->orderBy('id');
        if ($request->filled('warehouse_id')) {
            $query->where('warehouse_id', $request->integer('warehouse_id'));
        }
        $rows = $query->limit(1000)->get();
        $audit->record('inventory.balances.exported', $request->user(), null, ['count' => $rows->count()], $request->user(), $request->ip());

        return ApiResponse::data(InventoryBalanceResource::collection($rows));
    }

    public function variantLookup(Request $request): JsonResponse
    {
        $q = trim((string) $request->query('q', ''));
        $query = ProductVariant::query()->with('product:id,name,slug')->orderBy('sku');
        if ($q !== '') {
            $query->where(function ($b) use ($q): void {
                $b->where('sku', 'like', '%'.$q.'%')
                    ->orWhere('name', 'like', '%'.$q.'%')
                    ->orWhereHas('product', fn ($p) => $p->where('name', 'like', '%'.$q.'%'));
            });
        }

        return ApiResponse::data($query->limit(25)->get()->map(fn ($v) => [
            'id' => $v->id,
            'sku' => $v->sku,
            'name' => $v->name,
            'product_name' => $v->product?->name,
        ])->values());
    }

    public function show(InventoryBalance $balance): JsonResponse
    {
        $balance->load(['warehouse:id,code,name', 'variant.product:id,name,slug']);

        return ApiResponse::data(new InventoryBalanceResource($balance));
    }

    public function updateReorder(Request $request, InventoryBalance $balance): JsonResponse
    {
        $data = $request->validate([
            'reorder_point' => ['nullable', 'integer', 'min:0'],
            'reorder_quantity' => ['nullable', 'integer', 'min:1'],
        ]);

        $balance->fill($data)->save();

        return ApiResponse::data(new InventoryBalanceResource($balance->fresh(['warehouse', 'variant.product'])));
    }
}
