<?php

namespace App\Http\Controllers\Api\V1\Payments;

use App\Http\Controllers\Controller;
use App\Models\CodCollection;
use App\Models\CodRemittance;
use App\Models\Order;
use App\Services\Payments\CodService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CodController extends Controller
{
    public function __construct(
        private readonly CodService $cod,
    ) {}

    public function show(string $orderNumber): JsonResponse
    {
        $order = Order::query()->where('order_number', $orderNumber)->firstOrFail();
        $collection = $this->cod->ensureCollection($order);

        return ApiResponse::data($collection);
    }

    public function collect(Request $request, CodCollection $collection): JsonResponse
    {
        $data = $request->validate([
            'amount_minor' => ['required', 'integer', 'min:1'],
            'courier_code' => ['nullable', 'string', 'max:64'],
        ]);

        $collection = $this->cod->recordCollection(
            $collection,
            (int) $data['amount_minor'],
            $request->user(),
            $data['courier_code'] ?? null,
        );

        return ApiResponse::data($collection);
    }

    public function reverse(Request $request, CodCollection $collection): JsonResponse
    {
        $data = $request->validate([
            'reason' => ['required', 'string', 'max:255'],
        ]);

        return ApiResponse::data($this->cod->reverseCollection($collection, $request->user(), $data['reason']));
    }

    public function markDelivered(Request $request, CodCollection $collection): JsonResponse
    {
        return ApiResponse::data($this->cod->markDelivered($collection, $request->user()));
    }

    public function createRemittance(Request $request): JsonResponse
    {
        $data = $request->validate([
            'courier_code' => ['required', 'string', 'max:64'],
            'collection_ids' => ['required', 'array', 'min:1'],
            'collection_ids.*' => ['integer', 'exists:cod_collections,id'],
            'fee_amount_minor' => ['nullable', 'integer', 'min:0'],
        ]);

        $remittance = $this->cod->createRemittance(
            $data['courier_code'],
            $data['collection_ids'],
            (int) ($data['fee_amount_minor'] ?? 0),
            $request->user(),
        );

        return ApiResponse::data($remittance, 201);
    }

    public function reconcileRemittance(Request $request, CodRemittance $remittance): JsonResponse
    {
        return ApiResponse::data($this->cod->reconcileRemittance($remittance, $request->user()));
    }
}
