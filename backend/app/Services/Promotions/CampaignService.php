<?php

namespace App\Services\Promotions;

use App\Exceptions\DomainException;
use App\Models\Campaign;
use App\Models\PromotionRule;
use App\Models\User;
use Illuminate\Support\Str;

class CampaignService
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data, ?User $actor = null): Campaign
    {
        return Campaign::query()->create([
            'name' => $data['name'],
            'slug' => $data['slug'] ?? Str::slug($data['name']),
            'status' => 'draft',
            'workflow_status' => 'draft',
            'starts_at' => $data['starts_at'] ?? null,
            'ends_at' => $data['ends_at'] ?? null,
            'summary' => $data['summary'] ?? null,
            'is_flash_sale' => (bool) ($data['is_flash_sale'] ?? false),
            'allow_coupon_stacking' => (bool) ($data['allow_coupon_stacking'] ?? false),
            'eligibility' => $data['eligibility'] ?? null,
            'meta' => $data['meta'] ?? null,
        ]);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(Campaign $campaign, array $data): Campaign
    {
        $campaign->fill(collect($data)->only([
            'name', 'summary', 'starts_at', 'ends_at',
            'is_flash_sale', 'allow_coupon_stacking', 'eligibility', 'meta',
        ])->all())->save();

        return $campaign->fresh('rules');
    }

    public function pause(Campaign $campaign): Campaign
    {
        $campaign->status = 'paused';
        $campaign->save();

        return $campaign->fresh('rules');
    }

    /**
     * @param  array{type: string, config: array, priority?: int, stacks_with_coupons?: bool, code?: string}  $data
     */
    public function addRule(Campaign $campaign, array $data): PromotionRule
    {
        return PromotionRule::query()->create([
            'campaign_id' => $campaign->id,
            'type' => $data['type'],
            'code' => $data['code'] ?? null,
            'config' => $data['config'],
            'priority' => $data['priority'] ?? 100,
            'is_active' => true,
            'stacks_with_coupons' => (bool) ($data['stacks_with_coupons'] ?? false),
            'max_uses_per_customer' => $data['max_uses_per_customer'] ?? null,
        ]);
    }

    public function submitForApproval(Campaign $campaign): Campaign
    {
        $campaign->workflow_status = 'in_review';
        $campaign->save();

        return $campaign;
    }

    public function approve(Campaign $campaign, User $approver): Campaign
    {
        if (config('shopmind.commerce.promotions.flash_sale_requires_approval')
            && $campaign->is_flash_sale
            && $campaign->workflow_status !== 'in_review'
            && $campaign->workflow_status !== 'approved') {
            throw new DomainException('Flash sales require review before approval.', 422, 'promo_not_in_review');
        }

        $campaign->workflow_status = 'approved';
        $campaign->approved_by = $approver->id;
        $campaign->approved_at = now();
        $campaign->save();

        return $campaign;
    }

    public function activate(Campaign $campaign, User $actor): Campaign
    {
        if ($campaign->workflow_status !== 'approved' && $campaign->is_flash_sale) {
            throw new DomainException('Flash sale must be approved before activation.', 422, 'promo_not_approved');
        }
        if ($campaign->workflow_status !== 'approved' && config('shopmind.commerce.promotions.flash_sale_requires_approval')) {
            // Non-flash can activate from draft for simple campaigns after explicit approve path
            if ($campaign->approved_at === null && $campaign->is_flash_sale) {
                throw new DomainException('Campaign not approved.', 422, 'promo_not_approved');
            }
        }

        if ($campaign->approved_at === null) {
            $campaign->approved_by = $actor->id;
            $campaign->approved_at = now();
            $campaign->workflow_status = 'approved';
        }

        $campaign->status = 'active';
        $campaign->save();

        return $campaign;
    }
}
