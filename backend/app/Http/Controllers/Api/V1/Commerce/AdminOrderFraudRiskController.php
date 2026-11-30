<?php

namespace App\Http\Controllers\Api\V1\Commerce;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderFraudAssessment;
use App\Services\Ai\Fraud\OrderFraudRiskService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminOrderFraudRiskController extends Controller
{
    public function __construct(private readonly OrderFraudRiskService $fraud) {}

    public function show(string $orderNumber): JsonResponse
    {
        $order = Order::query()->where('order_number', $orderNumber)->firstOrFail();
        $row = OrderFraudAssessment::query()->where('order_id', $order->id)->first();

        return ApiResponse::data([
            'order_number' => $order->order_number,
            'assessment' => $this->fraud->publicPayload($row),
        ]);
    }

    public function reassess(string $orderNumber): JsonResponse
    {
        $order = Order::query()->where('order_number', $orderNumber)->firstOrFail();
        $row = $this->fraud->assess($order);

        return ApiResponse::data([
            'order_number' => $order->order_number,
            'assessment' => $this->fraud->publicPayload($row),
            'commerce_unchanged' => true,
            'auto_action' => 'none',
        ]);
    }

    public function review(Request $request, string $orderNumber): JsonResponse
    {
        $data = $request->validate([
            'review_status' => ['required', 'in:none,open,cleared,confirmed_risk'],
            'review_note' => ['nullable', 'string', 'max:500'],
            // Explicitly reject client-supplied scores — never trusted.
            'score' => ['prohibited'],
            'band' => ['prohibited'],
            'risk_score' => ['prohibited'],
        ]);

        $order = Order::query()->where('order_number', $orderNumber)->firstOrFail();
        $row = $this->fraud->updateReview(
            $order,
            $data['review_status'],
            $data['review_note'] ?? null,
            $request->user(),
        );

        return ApiResponse::data([
            'order_number' => $order->order_number,
            'assessment' => $this->fraud->publicPayload($row),
            'auto_action' => 'none',
            'note' => 'Manual review status only — does not cancel payment, reject the order, or blacklist the customer.',
        ]);
    }
}
