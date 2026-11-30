<?php

namespace App\Http\Controllers\Api\V1\Commerce;

use App\Http\Controllers\Controller;
use App\Http\Resources\Commerce\OrderListResource;
use App\Http\Resources\Commerce\OrderResource;
use App\Services\Commerce\OrderService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CustomerOrderController extends Controller
{
    public function __construct(
        private readonly OrderService $orders,
    ) {}

    public function summary(Request $request): JsonResponse
    {
        return ApiResponse::data($this->orders->summaryForCustomer($request->user()));
    }

    public function index(Request $request): JsonResponse
    {
        $perPage = min(max((int) $request->query('per_page', 10), 1), 20);
        $paginator = $this->orders->listForCustomer($request->user(), $perPage);

        return ApiResponse::data(OrderListResource::collection($paginator));
    }

    public function show(Request $request, string $orderNumber): JsonResponse
    {
        $order = $this->orders->findOwned($orderNumber, $request->user());

        return ApiResponse::data(new OrderResource($order));
    }

    public function cancel(Request $request, string $orderNumber): JsonResponse
    {
        $data = $request->validate([
            'reason' => ['nullable', 'string', 'max:128'],
        ]);

        $order = $this->orders->findOwned($orderNumber, $request->user());
        $order = $this->orders->cancel($order, $request->user(), $data['reason'] ?? null);

        return ApiResponse::data(new OrderResource($order));
    }
}
