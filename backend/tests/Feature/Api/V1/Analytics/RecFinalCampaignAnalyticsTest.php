<?php

namespace Tests\Feature\Api\V1\Analytics;

use App\Enums\StaffRole;
use App\Models\Campaign;
use App\Models\Order;
use App\Models\PromotionApplication;
use App\Models\User;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RecFinalCampaignAnalyticsTest extends TestCase
{
    use RefreshDatabase;

    public function test_campaign_attribution_dedupes_gmv_excludes_reversed_and_marks_unavailable_metrics(): void
    {
        $manager = User::factory()->staff(StaffRole::Manager)->create();
        $this->actingAs($manager);

        $campaign = Campaign::query()->create([
            'name' => 'REC-FINAL Flash',
            'slug' => 'rec-final-flash',
            'status' => 'active',
            'workflow_status' => 'approved',
            'starts_at' => now()->subDay(),
            'ends_at' => now()->addDay(),
        ]);

        $order = Order::factory()->create([
            'status' => 'placed',
            'payment_status' => 'paid',
            'channel' => 'storefront',
            'currency_code' => 'BDT',
            'total_amount_minor' => Money::toMinor(5000),
            'placed_at' => now(),
        ]);
        $cancelled = Order::factory()->create([
            'status' => 'cancelled',
            'payment_status' => 'paid',
            'channel' => 'storefront',
            'currency_code' => 'BDT',
            'total_amount_minor' => Money::toMinor(9000),
            'placed_at' => now(),
        ]);

        // Two applications on the same order — GMV must count once.
        PromotionApplication::query()->create([
            'application_ref' => 'PAP-REC-1',
            'order_id' => $order->id,
            'campaign_id' => $campaign->id,
            'currency_code' => 'BDT',
            'discount_amount_minor' => Money::toMinor(100),
            'status' => 'applied',
            'applied_at' => now(),
            'breakdown' => [],
        ]);
        PromotionApplication::query()->create([
            'application_ref' => 'PAP-REC-2',
            'order_id' => $order->id,
            'campaign_id' => $campaign->id,
            'currency_code' => 'BDT',
            'discount_amount_minor' => Money::toMinor(50),
            'status' => 'applied',
            'applied_at' => now(),
            'breakdown' => [],
        ]);
        PromotionApplication::query()->create([
            'application_ref' => 'PAP-REC-REV',
            'order_id' => $order->id,
            'campaign_id' => $campaign->id,
            'currency_code' => 'BDT',
            'discount_amount_minor' => Money::toMinor(200),
            'status' => 'reversed',
            'applied_at' => now(),
            'reversed_at' => now(),
            'breakdown' => [],
        ]);
        PromotionApplication::query()->create([
            'application_ref' => 'PAP-REC-CANCEL',
            'order_id' => $cancelled->id,
            'campaign_id' => $campaign->id,
            'currency_code' => 'BDT',
            'discount_amount_minor' => Money::toMinor(300),
            'status' => 'applied',
            'applied_at' => now(),
            'breakdown' => [],
        ]);

        $data = $this->getJson('/api/v1/staff/analytics/campaigns?channel=storefront')
            ->assertOk()
            ->json('data');

        $this->assertSame('BDT', $data['currency_code']);
        $this->assertSame('unavailable', $data['metric_quality']['impressions']);
        $this->assertSame('unavailable', $data['metric_quality']['clicks']);
        $this->assertSame('unavailable', $data['metric_quality']['roas']);
        $this->assertSame('tracked', $data['metric_quality']['attributed_gmv_minor']);

        $this->assertSame(1, $data['totals']['attributed_orders_count']);
        $this->assertSame(Money::toMinor(5000), $data['totals']['attributed_gmv_minor']);
        $this->assertSame(Money::toMinor(150), $data['totals']['discount_amount_minor']);

        $row = collect($data['campaigns'])->firstWhere('campaign_id', $campaign->id);
        $this->assertNotNull($row);
        $this->assertSame(1, $row['attributed_orders_count']);
        $this->assertSame(Money::toMinor(5000), $row['attributed_gmv_minor']);
        $this->assertSame(Money::toMinor(150), $row['discount_amount_minor']);
    }

    public function test_customer_cannot_view_campaign_analytics(): void
    {
        $customer = User::factory()->create();
        $this->actingAs($customer);
        $this->getJson('/api/v1/staff/analytics/campaigns')->assertForbidden();
    }
}
