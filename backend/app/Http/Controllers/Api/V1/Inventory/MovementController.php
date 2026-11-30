<?php

namespace App\Http\Controllers\Api\V1\Inventory;

use App\Http\Controllers\Controller;
use App\Models\InventoryMovement;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MovementController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = InventoryMovement::query()
            ->with(['warehouse:id,code,name', 'variant:id,sku,name'])
            ->orderByDesc('occurred_at')
            ->orderByDesc('id');

        if ($request->filled('product_variant_id')) {
            $query->where('product_variant_id', $request->integer('product_variant_id'));
        }
        if ($request->filled('warehouse_id')) {
            $query->where('warehouse_id', $request->integer('warehouse_id'));
        }
        if ($request->filled('type')) {
            $query->where('type', $request->string('type'));
        }
        if ($q = $request->query('q')) {
            $query->where(function ($b) use ($q): void {
                $b->where('movement_ref', 'like', '%'.$q.'%')
                    ->orWhere('reason_code', 'like', '%'.$q.'%')
                    ->orWhereHas('variant', fn ($v) => $v->where('sku', 'like', '%'.$q.'%'));
            });
        }

        $perPage = min(max((int) $request->input('per_page', 25), 1), 100);
        $page = max((int) $request->input('page', 1), 1);

        return ApiResponse::data($query->paginate($perPage, ['*'], 'page', $page));
    }
}
