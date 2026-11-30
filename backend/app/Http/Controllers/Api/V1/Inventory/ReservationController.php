<?php

namespace App\Http\Controllers\Api\V1\Inventory;

use App\Http\Controllers\Controller;
use App\Http\Resources\Inventory\ReservationResource;
use App\Models\InventoryReservation;
use App\Services\Inventory\ReservationService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReservationController extends Controller
{
    public function __construct(
        private readonly ReservationService $reservations,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = InventoryReservation::query()->latest('id');
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }
        if ($request->filled('warehouse_id')) {
            $query->where('warehouse_id', $request->integer('warehouse_id'));
        }

        return ApiResponse::data(ReservationResource::collection($query->paginate(25)));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'warehouse_id' => ['required', 'integer', 'exists:warehouses,id'],
            'product_variant_id' => ['required', 'integer', 'exists:product_variants,id'],
            'warehouse_bin_id' => ['nullable', 'integer', 'exists:warehouse_bins,id'],
            'quantity' => ['required', 'integer', 'min:1'],
            'owner_type' => ['required', 'string', 'in:cart,checkout,order'],
            'owner_id' => ['required', 'integer', 'min:1'],
            'idempotency_key' => ['nullable', 'string', 'max:128'],
            'expires_at' => ['nullable', 'date'],
        ]);

        $reservation = $this->reservations->reserve($data, $request->user());

        return ApiResponse::data(new ReservationResource($reservation), 201);
    }

    public function release(Request $request, InventoryReservation $reservation): JsonResponse
    {
        $data = $request->validate([
            'idempotency_key' => ['nullable', 'string', 'max:128'],
        ]);

        $reservation = $this->reservations->release(
            $reservation,
            $request->user(),
            $data['idempotency_key'] ?? null,
        );

        return ApiResponse::data(new ReservationResource($reservation));
    }

    public function convert(Request $request, InventoryReservation $reservation): JsonResponse
    {
        $data = $request->validate([
            'idempotency_key' => ['nullable', 'string', 'max:128'],
        ]);

        $reservation = $this->reservations->convertToFulfillment(
            $reservation,
            $request->user(),
            $data['idempotency_key'] ?? null,
        );

        return ApiResponse::data(new ReservationResource($reservation));
    }

    public function expireDue(Request $request): JsonResponse
    {
        $count = $this->reservations->expireDue($request->user());

        return ApiResponse::data(['expired' => $count]);
    }
}
