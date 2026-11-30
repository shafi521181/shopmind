<?php

namespace App\Services\Promotions;

use App\Exceptions\DomainException;
use App\Models\Order;
use App\Models\PromotionApplication;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PromotionReversalService
{
    /**
     * Record applied promotions on an order for later return reversal.
     *
     * @param  array<string, mixed>  $quote from PromotionEngine::quote
     */
    public function recordApplication(Order $order, array $quote): void
    {
        if (($quote['discount_amount_minor'] ?? 0) < 1) {
            return;
        }

        PromotionApplication::query()->create([
            'application_ref' => 'PAP-'.strtoupper(Str::random(10)),
            'order_id' => $order->id,
            'campaign_id' => $quote['campaign_discounts'][0]['campaign_id'] ?? null,
            'promotion_rule_id' => $quote['campaign_discounts'][0]['rule_id'] ?? null,
            'coupon_id' => $quote['coupon']->id ?? null,
            'currency_code' => $order->currency_code,
            'discount_amount_minor' => (int) $quote['discount_amount_minor'],
            'status' => 'applied',
            'breakdown' => [
                'coupon_discount_amount_minor' => $quote['coupon_discount_amount_minor'] ?? 0,
                'campaign_discount_amount_minor' => $quote['campaign_discount_amount_minor'] ?? 0,
                'campaign_discounts' => $quote['campaign_discounts'] ?? [],
                'stacking_applied' => $quote['stacking_applied'] ?? false,
            ],
            'applied_at' => now(),
        ]);
    }

    /**
     * Reverse promotion benefit proportionally on return (audit trail only — money via refunds).
     */
    public function reverseForOrder(Order $order, int $reversalAmountMinor, ?User $actor = null): PromotionApplication
    {
        $app = PromotionApplication::query()
            ->where('order_id', $order->id)
            ->where('status', 'applied')
            ->latest('id')
            ->first();

        if (! $app) {
            throw new DomainException('No applied promotion to reverse.', 422, 'no_promo_application');
        }

        return DB::transaction(function () use ($app, $reversalAmountMinor, $actor) {
            $app->status = 'reversed';
            $app->reversed_at = now();
            $breakdown = $app->breakdown ?? [];
            $breakdown['reversed_amount_minor'] = min($reversalAmountMinor, $app->discount_amount_minor);
            $breakdown['reversed_by'] = $actor?->id;
            $app->breakdown = $breakdown;
            $app->save();

            return $app->fresh();
        });
    }
}
