<?php

namespace App\Http\Controllers\Api\V1\Promotions;

use App\Http\Controllers\Controller;
use App\Models\Campaign;
use App\Models\Coupon;
use App\Models\Order;
use App\Services\Promotions\CampaignService;
use App\Services\Promotions\CouponAdminService;
use App\Services\Promotions\PromotionEngine;
use App\Services\Promotions\PromotionReversalService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PromotionController extends Controller
{
    public function __construct(
        private readonly CampaignService $campaigns,
        private readonly CouponAdminService $coupons,
        private readonly PromotionEngine $engine,
        private readonly PromotionReversalService $reversals,
    ) {}

    public function quote(Request $request): JsonResponse
    {
        $data = $request->validate([
            'subtotal_amount_minor' => ['required', 'integer', 'min:0'],
            'coupon_code' => ['nullable', 'string', 'max:64'],
            'shipping_amount_minor' => ['nullable', 'integer', 'min:0'],
        ]);

        return ApiResponse::data($this->engine->quote((int) $data['subtotal_amount_minor'], [
            'coupon_code' => $data['coupon_code'] ?? null,
            'user_id' => $request->user()?->id,
            'shipping_amount_minor' => (int) ($data['shipping_amount_minor'] ?? 0),
        ]));
    }

    /**
     * Public active campaigns for CMS flash_deals / countdown sections.
     * Presentation only — discount amounts always come from quote/engine at checkout.
     */
    public function publicActiveCampaigns(Request $request): JsonResponse
    {
        $flashOnly = $request->boolean('flash_only');
        $query = Campaign::query()
            ->where('status', 'active')
            ->where(function ($q) {
                $q->whereNull('starts_at')->orWhere('starts_at', '<=', now());
            })
            ->where(function ($q) {
                $q->whereNull('ends_at')->orWhere('ends_at', '>=', now());
            })
            ->orderBy('ends_at');

        if ($flashOnly) {
            $query->where('is_flash_sale', true);
        }

        $rows = $query->limit(20)->get()->filter(fn (Campaign $c) => $c->isLive())->values();

        return ApiResponse::data($rows->map(fn (Campaign $c) => [
            'id' => $c->id,
            'name' => $c->name,
            'slug' => $c->slug ?? null,
            'is_flash_sale' => (bool) $c->is_flash_sale,
            'starts_at' => $c->starts_at?->toIso8601String(),
            'ends_at' => $c->ends_at?->toIso8601String(),
            'meta' => [
                'headline' => is_array($c->meta) ? ($c->meta['headline'] ?? null) : null,
                'cta_label' => is_array($c->meta) ? ($c->meta['cta_label'] ?? null) : null,
                'cta_href' => is_array($c->meta) ? ($c->meta['cta_href'] ?? '/deals') : '/deals',
            ],
        ])->all());
    }

    public function indexCampaigns(Request $request): JsonResponse
    {
        $query = Campaign::query()->with('rules')->withCount('rules');
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }
        if ($q = $request->query('q')) {
            $query->where(function ($b) use ($q): void {
                $b->where('name', 'like', '%'.$q.'%')->orWhere('slug', 'like', '%'.$q.'%');
            });
        }
        if ($request->boolean('flash_only')) {
            $query->where('is_flash_sale', true);
        }
        $sort = (string) $request->query('sort', 'id');
        $dir = strtolower((string) $request->query('dir', 'desc')) === 'asc' ? 'asc' : 'desc';
        $allowed = ['id' => 'id', 'name' => 'name', 'status' => 'status', 'starts_at' => 'starts_at', 'ends_at' => 'ends_at'];
        $query->orderBy($allowed[$sort] ?? 'id', $dir);

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);

        return ApiResponse::data($query->paginate($perPage));
    }

    public function showCampaign(Campaign $campaign): JsonResponse
    {
        return ApiResponse::data($campaign->load('rules'));
    }

    public function updateCampaign(Request $request, Campaign $campaign): JsonResponse
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:200'],
            'summary' => ['nullable', 'string'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'is_flash_sale' => ['sometimes', 'boolean'],
            'allow_coupon_stacking' => ['sometimes', 'boolean'],
            'eligibility' => ['nullable', 'array'],
        ]);

        return ApiResponse::data($this->campaigns->update($campaign, $data));
    }

    public function pauseCampaign(Campaign $campaign): JsonResponse
    {
        return ApiResponse::data($this->campaigns->pause($campaign));
    }

    public function indexCoupons(Request $request): JsonResponse
    {
        $query = Coupon::query()->with('campaign:id,name,status');
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }
        if ($q = $request->query('q')) {
            $query->where('code', 'like', '%'.$q.'%');
        }
        $sort = (string) $request->query('sort', 'id');
        $dir = strtolower((string) $request->query('dir', 'desc')) === 'asc' ? 'asc' : 'desc';
        $allowed = ['id' => 'id', 'code' => 'code', 'status' => 'status', 'discount_value' => 'discount_value', 'redemption_count' => 'redemption_count'];
        $query->orderBy($allowed[$sort] ?? 'id', $dir);

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);

        return ApiResponse::data($query->paginate($perPage));
    }

    public function showCoupon(Coupon $coupon): JsonResponse
    {
        $coupon->load(['campaign:id,name,status', 'redemptions' => fn ($q) => $q->latest('id')->limit(20)]);

        return ApiResponse::data($coupon);
    }

    public function storeCampaign(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:200'],
            'slug' => ['nullable', 'string', 'max:200'],
            'summary' => ['nullable', 'string'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'is_flash_sale' => ['nullable', 'boolean'],
            'allow_coupon_stacking' => ['nullable', 'boolean'],
            'eligibility' => ['nullable', 'array'],
        ]);

        return ApiResponse::data($this->campaigns->create($data, $request->user()), 201);
    }

    public function addRule(Request $request, Campaign $campaign): JsonResponse
    {
        $data = $request->validate([
            'type' => ['required', 'in:percent_off,fixed_off,free_shipping,bogo'],
            'config' => ['required', 'array'],
            'priority' => ['nullable', 'integer', 'min:1'],
            'stacks_with_coupons' => ['nullable', 'boolean'],
            'code' => ['nullable', 'string', 'max:64'],
        ]);

        return ApiResponse::data($this->campaigns->addRule($campaign, $data), 201);
    }

    public function submitCampaign(Campaign $campaign): JsonResponse
    {
        return ApiResponse::data($this->campaigns->submitForApproval($campaign));
    }

    public function approveCampaign(Request $request, Campaign $campaign): JsonResponse
    {
        return ApiResponse::data($this->campaigns->approve($campaign, $request->user()));
    }

    public function activateCampaign(Request $request, Campaign $campaign): JsonResponse
    {
        return ApiResponse::data($this->campaigns->activate($campaign, $request->user()));
    }

    public function storeCoupon(Request $request): JsonResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:64'],
            'campaign_id' => ['nullable', 'integer', 'exists:campaigns,id'],
            'discount_type' => ['required', 'in:percent_off,fixed_off'],
            'discount_value' => ['required', 'integer', 'min:1'],
            'min_subtotal_amount_minor' => ['nullable', 'integer', 'min:0'],
            'max_discount_amount_minor' => ['nullable', 'integer', 'min:0'],
            'max_redemptions' => ['nullable', 'integer', 'min:1'],
            'max_redemptions_per_user' => ['nullable', 'integer', 'min:1'],
            'stackable' => ['nullable', 'boolean'],
            'requires_approval' => ['nullable', 'boolean'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date'],
            'channels' => ['nullable', 'array'],
            'channels.*' => ['string', 'in:web,pos'],
        ]);

        return ApiResponse::data($this->coupons->create($data, $request->user()), 201);
    }

    public function approveCoupon(Request $request, Coupon $coupon): JsonResponse
    {
        return ApiResponse::data($this->coupons->approve($coupon, $request->user()));
    }

    public function updateCoupon(Request $request, Coupon $coupon): JsonResponse
    {
        $data = $request->validate([
            'code' => ['sometimes', 'string', 'max:64'],
            'campaign_id' => ['nullable', 'integer', 'exists:campaigns,id'],
            'discount_type' => ['sometimes', 'in:percent_off,fixed_off'],
            'discount_value' => ['sometimes', 'integer', 'min:1'],
            'min_subtotal_amount_minor' => ['nullable', 'integer', 'min:0'],
            'max_discount_amount_minor' => ['nullable', 'integer', 'min:0'],
            'max_redemptions' => ['nullable', 'integer', 'min:1'],
            'max_redemptions_per_user' => ['nullable', 'integer', 'min:1'],
            'stackable' => ['sometimes', 'boolean'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date'],
            'channels' => ['sometimes', 'nullable', 'array'],
            'channels.*' => ['string', 'in:web,pos'],
        ]);

        return ApiResponse::data($this->coupons->update($coupon, $data, $request->user()));
    }

    public function toggleCoupon(Request $request, Coupon $coupon): JsonResponse
    {
        $data = $request->validate(['enabled' => ['required', 'boolean']]);
        $updated = $data['enabled']
            ? $this->coupons->enable($coupon, $request->user())
            : $this->coupons->deactivate($coupon, $request->user());

        return ApiResponse::data($updated);
    }

    public function bulkCouponStatus(Request $request): JsonResponse
    {
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:200'],
            'ids.*' => ['integer', 'exists:coupons,id'],
            'enabled' => ['required', 'boolean'],
        ]);

        $updated = 0;
        $failed = [];
        foreach ($data['ids'] as $id) {
            $coupon = Coupon::query()->find($id);
            if (! $coupon) {
                continue;
            }
            try {
                if ($data['enabled']) {
                    $this->coupons->enable($coupon, $request->user());
                } else {
                    $this->coupons->deactivate($coupon, $request->user());
                }
                $updated++;
            } catch (\Throwable $e) {
                $failed[] = ['id' => $id, 'message' => $e->getMessage()];
            }
        }

        return ApiResponse::data(['updated' => $updated, 'failed' => $failed]);
    }

    public function reverse(Request $request): JsonResponse
    {
        $data = $request->validate([
            'order_number' => ['required', 'string'],
            'amount_minor' => ['required', 'integer', 'min:1'],
        ]);
        $order = Order::query()->where('order_number', $data['order_number'])->firstOrFail();

        return ApiResponse::data(
            $this->reversals->reverseForOrder($order, (int) $data['amount_minor'], $request->user())
        );
    }
}
