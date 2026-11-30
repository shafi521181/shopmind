<?php

namespace App\Services\Promotions;

use App\Exceptions\DomainException;
use App\Models\Coupon;
use App\Models\User;
use App\Services\Audit\AuditLogger;

class CouponAdminService
{
    public function __construct(
        private readonly ?AuditLogger $audit = null,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data, ?User $actor = null): Coupon
    {
        $code = strtoupper(trim((string) $data['code']));
        if (Coupon::query()->where('code', $code)->exists()) {
            throw new DomainException("Coupon code {$code} already exists.", 422, 'coupon_code_taken');
        }
        $this->assertValidDiscount($data);

        $requiresApproval = (bool) ($data['requires_approval'] ?? false);

        $coupon = Coupon::query()->create([
            'campaign_id' => $data['campaign_id'] ?? null,
            'code' => $code,
            'status' => $requiresApproval ? 'pending' : 'active',
            'discount_type' => $data['discount_type'],
            'discount_value' => $data['discount_value'],
            'min_subtotal_amount_minor' => $data['min_subtotal_amount_minor'] ?? null,
            'max_discount_amount_minor' => $data['max_discount_amount_minor'] ?? null,
            'max_redemptions' => $data['max_redemptions'] ?? null,
            'max_redemptions_per_user' => $data['max_redemptions_per_user'] ?? null,
            'stackable' => (bool) ($data['stackable'] ?? false),
            'requires_approval' => $requiresApproval,
            'starts_at' => $data['starts_at'] ?? null,
            'ends_at' => $data['ends_at'] ?? null,
            'eligibility' => $this->withChannels($data['eligibility'] ?? null, $data),
            'redemption_count' => 0,
        ]);

        $this->audit?->record('promotions.coupon.created', $coupon, null, ['code' => $coupon->code], $actor);

        return $coupon;
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(Coupon $coupon, array $data, ?User $actor = null): Coupon
    {
        if (isset($data['code'])) {
            $code = strtoupper(trim((string) $data['code']));
            if (Coupon::query()->where('code', $code)->where('id', '!=', $coupon->id)->exists()) {
                throw new DomainException("Coupon code {$code} already exists.", 422, 'coupon_code_taken');
            }
            $data['code'] = $code;
        }

        $type = $data['discount_type'] ?? $coupon->discount_type;
        $val = $data['discount_value'] ?? $coupon->discount_value;
        $this->assertValidDiscount(['discount_type' => $type, 'discount_value' => $val]);

        if (array_key_exists('channels', $data)) {
            $data['eligibility'] = $this->withChannels($data['eligibility'] ?? $coupon->eligibility, $data);
        }

        $before = $coupon->only(['code', 'status', 'discount_type', 'discount_value', 'stackable', 'eligibility']);
        $coupon->fill(collect($data)->only([
            'campaign_id', 'code', 'discount_type', 'discount_value',
            'min_subtotal_amount_minor', 'max_discount_amount_minor',
            'max_redemptions', 'max_redemptions_per_user',
            'stackable', 'starts_at', 'ends_at', 'eligibility',
        ])->all())->save();

        $this->audit?->record('promotions.coupon.updated', $coupon, $before, $coupon->only(array_keys($before)), $actor);

        return $coupon->fresh();
    }

    /**
     * @param  array<string, mixed>|null  $eligibility
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>|null
     */
    private function withChannels(?array $eligibility, array $data): ?array
    {
        if (! array_key_exists('channels', $data)) {
            return $eligibility;
        }
        $eligibility = $eligibility ?? [];
        $channels = array_values(array_unique(array_map('strval', (array) ($data['channels'] ?? []))));
        if ($channels === []) {
            unset($eligibility['channels']);
        } else {
            $eligibility['channels'] = $channels;
        }

        return $eligibility === [] ? null : $eligibility;
    }

    public function approve(Coupon $coupon, User $approver): Coupon
    {
        $coupon->status = 'active';
        $coupon->approved_by = $approver->id;
        $coupon->approved_at = now();
        $coupon->requires_approval = false;
        $coupon->save();

        $this->audit?->record('promotions.coupon.approved', $coupon, null, ['status' => 'active'], $approver);

        return $coupon;
    }

    public function enable(Coupon $coupon, ?User $actor = null): Coupon
    {
        if ($coupon->requires_approval && $coupon->approved_at === null) {
            throw new DomainException('Coupon awaits approval before enabling.', 422, 'coupon_not_approved');
        }
        $coupon->status = 'active';
        $coupon->save();

        $this->audit?->record('promotions.coupon.enabled', $coupon, null, ['status' => 'active'], $actor);

        return $coupon;
    }

    public function deactivate(Coupon $coupon, ?User $actor = null): Coupon
    {
        $coupon->status = 'disabled';
        $coupon->save();

        $this->audit?->record('promotions.coupon.disabled', $coupon, null, ['status' => 'disabled'], $actor);

        return $coupon;
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function assertValidDiscount(array $data): void
    {
        if (($data['discount_type'] ?? '') === 'percent_off' && (int) ($data['discount_value'] ?? 0) > 100) {
            throw new DomainException('Percentage discount cannot exceed 100%.', 422, 'invalid_discount');
        }
    }
}
