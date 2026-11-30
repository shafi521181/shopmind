<?php

namespace App\Http\Controllers\Api\V1\Commerce;

use App\Http\Controllers\Controller;
use App\Http\Resources\Commerce\OrderResource;
use App\Models\FulfillmentAllocation;
use App\Models\Order;
use App\Models\PickTask;
use App\Models\Shipment;
use App\Services\Commerce\FulfillmentService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FulfillmentController extends Controller
{
    public function __construct(
        private readonly FulfillmentService $fulfillment,
    ) {}

    public function confirm(Request $request, string $orderNumber): JsonResponse
    {
        $order = Order::query()->where('order_number', $orderNumber)->firstOrFail();
        $order = $this->fulfillment->confirm($order, $request->user());

        return ApiResponse::data(new OrderResource($order));
    }

    public function allocate(Request $request, string $orderNumber): JsonResponse
    {
        $data = $request->validate([
            'lines' => ['nullable', 'array'],
            'lines.*.order_item_id' => ['required_with:lines', 'integer', 'exists:order_items,id'],
            'lines.*.quantity' => ['required_with:lines', 'integer', 'min:1'],
        ]);

        $order = Order::query()->where('order_number', $orderNumber)->firstOrFail();
        $order = $this->fulfillment->allocate($order, $data['lines'] ?? null, $request->user());

        return ApiResponse::data(new OrderResource($order));
    }

    public function createPickTask(Request $request, string $orderNumber): JsonResponse
    {
        $order = Order::query()->where('order_number', $orderNumber)->firstOrFail();
        $task = $this->fulfillment->createPickTask($order, $request->user());

        return ApiResponse::data($task, 201);
    }

    public function startPick(Request $request, PickTask $pickTask): JsonResponse
    {
        return ApiResponse::data($this->fulfillment->startPick($pickTask, $request->user()));
    }

    public function completePick(Request $request, PickTask $pickTask): JsonResponse
    {
        $data = $request->validate([
            'picks' => ['required', 'array', 'min:1'],
            'picks.*.pick_task_line_id' => ['required', 'integer', 'exists:pick_task_lines,id'],
            'picks.*.quantity_picked' => ['required', 'integer', 'min:0'],
        ]);

        $task = $this->fulfillment->completePick($pickTask, $data['picks'], $request->user());

        return ApiResponse::data($task);
    }

    public function pack(Request $request, string $orderNumber): JsonResponse
    {
        $data = $request->validate([
            'pick_task_id' => ['required', 'integer', 'exists:pick_tasks,id'],
            'carrier_code' => ['nullable', 'string', 'max:64'],
            'packages' => ['required', 'array', 'min:1'],
            'packages.*.package_code' => ['required', 'string', 'max:64'],
            'packages.*.weight_grams' => ['nullable', 'integer', 'min:0'],
            'packages.*.items' => ['required', 'array', 'min:1'],
            'packages.*.items.*.order_item_id' => ['required', 'integer', 'exists:order_items,id'],
            'packages.*.items.*.quantity' => ['required', 'integer', 'min:1'],
        ]);

        $order = Order::query()->where('order_number', $orderNumber)->firstOrFail();
        $shipment = $this->fulfillment->pack($order, $data, $request->user());

        return ApiResponse::data($shipment, 201);
    }

    public function dispatch(Request $request, Shipment $shipment): JsonResponse
    {
        $data = $request->validate([
            'items' => ['nullable', 'array'],
            'items.*.order_item_id' => ['required_with:items', 'integer'],
            'items.*.quantity' => ['required_with:items', 'integer', 'min:1'],
            'tracking_number' => ['nullable', 'string', 'max:64'],
        ]);

        $shipment = $this->fulfillment->dispatch(
            $shipment,
            $data['items'] ?? null,
            $request->user(),
            $data['tracking_number'] ?? null,
        );

        return ApiResponse::data($shipment);
    }

    public function exception(Request $request, Shipment $shipment): JsonResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:64'],
            'note' => ['nullable', 'string'],
        ]);

        $shipment = $this->fulfillment->recordException($shipment, $data['code'], $data['note'] ?? null, $request->user());

        return ApiResponse::data($shipment);
    }

    public function reverseAllocation(Request $request, FulfillmentAllocation $allocation): JsonResponse
    {
        $allocation = $this->fulfillment->reverseAllocation($allocation, $request->user());

        return ApiResponse::data($allocation);
    }

    public function deliver(Request $request, Shipment $shipment): JsonResponse
    {
        $data = $request->validate([
            'note' => ['nullable', 'string', 'max:255'],
        ]);

        return ApiResponse::data($this->fulfillment->confirmDelivery($shipment, $request->user(), $data['note'] ?? null));
    }
}
