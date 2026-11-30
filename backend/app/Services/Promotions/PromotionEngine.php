<?php

namespace App\Services\Promotions;

use App\Exceptions\DomainException;
use App\Models\Campaign;
use App\Models\Coupon;
use App\Models\CouponRedemption;
use App\Models\PromotionRule;
use App\Services\Commerce\CouponValidationService;
use Illuminate\Support\Collection;

/**
 * Server-side promotion calculation. Never trust client discount amounts.
 */
class PromotionEngine
{
    public function __construct(
        private readonly CouponValidationService $coupons,
    ) {}

    /**
     * @param  array{coupon_code?: string|null, user_id?: int|null, shipping_amount_minor?: int, channel?: string}  $context
     * @return array{
     *   discount_amount_minor: int,
     *   shipping_discount_minor: int,
     *   coupon: ?Coupon,
     *   campaign_discounts: list<array<string, mixed>>,
     *   stacking_applied: bool,
     *   warnings: list<string>,
     *   display_disclaimer: string
     * }
     */
    public function quote(int $subtotalMinor, array $context = []): array
    {
        $warnings = [];
        $campaignDiscounts = [];
        $shippingDiscount = 0;
        $autoDiscount = 0;

        $liveCampaigns = Campaign::query()
            ->where('status', 'active')
            ->where(function ($q) {
                $q->whereNull('starts_at')->orWhere('starts_at', '<=', now());
            })
            ->where(function ($q) {
                $q->whereNull('ends_at')->orWhere('ends_at', '>=', now());
            })
            ->with(['rules' => fn ($q) => $q->where('is_active', true)->orderBy('priority')])
            ->get();

        foreach ($liveCampaigns as $campaign) {
            if (! $this->eligible($campaign, $subtotalMinor, $context)) {
                continue;
            }
            foreach ($campaign->rules as $rule) {
                $amount = $this->ruleDiscount($rule, $subtotalMinor, (int) ($context['shipping_amount_minor'] ?? 0));
                if ($amount['cart'] > 0) {
                    $autoDiscount += $amount['cart'];
                    $campaignDiscounts[] = [
                        'campaign_id' => $campaign->id,
                        'rule_id' => $rule->id,
                        'type' => $rule->type,
                        'discount_amount_minor' => $amount['cart'],
                        'is_flash_sale' => (bool) $campaign->is_flash_sale,
                    ];
                }
                $shippingDiscount += $amount['shipping'];
            }
        }

        $couponQuote = ['coupon' => null, 'discount_amount_minor' => 0];
        $couponCode = $context['coupon_code'] ?? null;
        if ($couponCode) {
            $couponQuote = $this->coupons->validateAndQuote($couponCode, $subtotalMinor);
            $coupon = $couponQuote['coupon'];
            if ($coupon && $coupon->requires_approval && $coupon->approved_at === null) {
                throw new DomainException('Coupon awaits approval and cannot be used.', 422, 'coupon_not_approved');
            }
            if ($coupon && ! $this->channelAllowed($coupon->eligibility, $context)) {
                throw new DomainException('This coupon is not valid for this sales channel.', 422, 'coupon_channel_ineligible');
            }
            if ($coupon && ! $this->couponEligible($coupon, $context)) {
                throw new DomainException('Customer or cart does not meet coupon eligibility.', 422, 'coupon_ineligible');
            }
            if ($coupon && isset($context['user_id'])) {
                $this->assertPerUserLimit($coupon, (int) $context['user_id']);
            }
        }

        $stacking = false;
        $couponDiscount = $couponQuote['discount_amount_minor'];
        if ($couponDiscount > 0 && $autoDiscount > 0) {
            $coupon = $couponQuote['coupon'];
            $allow = (bool) ($coupon?->stackable)
                || $liveCampaigns->contains(fn (Campaign $c) => $c->allow_coupon_stacking && $c->isLive());
            if (! $allow && ! config('shopmind.commerce.promotions.allow_coupon_stacking_default')) {
                // Prefer the larger single discount — avoid misleading stacked displays.
                if ($couponDiscount >= $autoDiscount) {
                    $warnings[] = 'Campaign auto-discount not stacked with coupon (policy).';
                    $autoDiscount = 0;
                    $campaignDiscounts = [];
                } else {
                    $warnings[] = 'Coupon not stacked with larger campaign discount (policy).';
                    $couponDiscount = 0;
                    $couponQuote['coupon'] = null;
                }
            } else {
                $stacking = true;
            }
        }

        $combined = $autoDiscount + $couponDiscount;
        $maxBps = (int) config('shopmind.commerce.promotions.max_combined_discount_bps', 8000);
        $cap = (int) floor($subtotalMinor * $maxBps / 10000);
        if ($combined > $cap) {
            $warnings[] = 'Discount capped by policy to avoid misleading totals.';
            $scale = $cap > 0 ? $cap / $combined : 0;
            $autoDiscount = (int) floor($autoDiscount * $scale);
            $couponDiscount = (int) floor($couponDiscount * $scale);
            $combined = $autoDiscount + $couponDiscount;
        }

        $combined = min($combined, $subtotalMinor);

        return [
            'discount_amount_minor' => $combined,
            'shipping_discount_minor' => min($shippingDiscount, (int) ($context['shipping_amount_minor'] ?? 0)),
            'coupon' => $couponQuote['coupon'],
            'coupon_discount_amount_minor' => $couponDiscount,
            'campaign_discount_amount_minor' => $autoDiscount,
            'campaign_discounts' => $campaignDiscounts,
            'stacking_applied' => $stacking,
            'warnings' => $warnings,
            'display_disclaimer' => (string) config('shopmind.commerce.promotions.display_disclaimer'),
        ];
    }

    /**
     * @param  array<string, mixed>  $context
     */
    private function eligible(Campaign $campaign, int $subtotalMinor, array $context): bool
    {
        if ($campaign->status !== 'active') {
            return false;
        }
        $eligibility = $campaign->eligibility ?? [];
        if (! $this->channelAllowed($eligibility, $context)) {
            return false;
        }
        if (isset($eligibility['min_subtotal_amount_minor']) && $subtotalMinor < (int) $eligibility['min_subtotal_amount_minor']) {
            return false;
        }

        return true;
    }

    /**
     * @return array{cart: int, shipping: int}
     */
    private function ruleDiscount(PromotionRule $rule, int $subtotalMinor, int $shippingMinor): array
    {
        $config = $rule->config ?? [];

        return match ($rule->type) {
            'percent_off' => [
                'cart' => (int) floor($subtotalMinor * ((int) ($config['percent'] ?? 0)) / 100),
                'shipping' => 0,
            ],
            'fixed_off' => [
                'cart' => min($subtotalMinor, (int) ($config['amount_minor'] ?? 0)),
                'shipping' => 0,
            ],
            'free_shipping' => [
                'cart' => 0,
                'shipping' => $shippingMinor,
            ],
            'bogo' => [
                // Conservative: config.discount_amount_minor must be precomputed server-side for cart lines.
                'cart' => min($subtotalMinor, (int) ($config['discount_amount_minor'] ?? 0)),
                'shipping' => 0,
            ],
            default => ['cart' => 0, 'shipping' => 0],
        };
    }

    /**
     * Promotions without an explicit `channels` list stay web-only so storefront
     * campaigns never leak into in-store pricing by default.
     *
     * @param  array<string, mixed>|null  $eligibility
     * @param  array<string, mixed>  $context
     */
    private function channelAllowed(?array $eligibility, array $context): bool
    {
        $channel = (string) ($context['channel'] ?? 'web');
        $channels = is_array($eligibility) ? ($eligibility['channels'] ?? null) : null;
        if (is_array($channels) && $channels !== []) {
            return in_array($channel, array_map('strval', $channels), true);
        }

        return $channel === 'web';
    }

    private function assertPerUserLimit(Coupon $coupon, int $userId): void
    {
        if ($coupon->max_redemptions_per_user === null) {
            return;
        }
        $used = CouponRedemption::query()
            ->where('coupon_id', $coupon->id)
            ->where('user_id', $userId)
            ->count();
        if ($used >= $coupon->max_redemptions_per_user) {
            throw new DomainException('Coupon per-user redemption limit reached.', 422, 'coupon_user_limit');
        }
    }

    /**
     * @param  array<string, mixed>  $context
     */
    private function couponEligible(Coupon $coupon, array $context): bool
    {
        $eligibility = $coupon->eligibility ?? [];
        if (! is_array($eligibility) || $eligibility === []) {
            return true;
        }
        if (! empty($eligibility['user_ids']) && is_array($eligibility['user_ids'])) {
            if (empty($context['user_id']) || ! in_array((int) $context['user_id'], array_map('intval', $eligibility['user_ids']), true)) {
                return false;
            }
        }

        return true;
    }
}
