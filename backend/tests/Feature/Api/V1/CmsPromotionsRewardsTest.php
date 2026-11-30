<?php

namespace Tests\Feature\Api\V1;

use App\Enums\StaffRole;
use App\Models\Campaign;
use App\Models\CmsPage;
use App\Models\Coupon;
use App\Models\GiftCard;
use App\Models\LoyaltyAccount;
use App\Models\Order;
use App\Models\PromotionApplication;
use App\Models\RewardsLiabilityEntry;
use App\Models\StoreCreditAccount;
use App\Models\User;
use App\Services\Loyalty\GiftCardService;
use App\Services\Loyalty\LoyaltyService;
use App\Services\Loyalty\ReferralService;
use App\Services\Loyalty\StoreCreditService;
use App\Services\Promotions\PromotionEngine;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CmsPromotionsRewardsTest extends TestCase
{
    use RefreshDatabase;

    public function test_cms_page_workflow_publish_rollback_and_public_seo(): void
    {
        $manager = User::factory()->staff(StaffRole::Manager)->create();
        $this->actingAs($manager);

        $page = $this->postJson('/api/v1/staff/cms/pages', [
            'title' => 'Home EN',
            'slug' => 'home',
            'locale' => 'en',
            'seo_title' => 'ShopMind Home',
            'seo_description' => 'AI commerce home',
            'canonical_url' => 'https://example.test/en/home',
        ])->assertCreated()->json('data');

        $this->postJson("/api/v1/staff/cms/pages/{$page['id']}/sections", [
            'key' => 'hero',
            'type' => 'hero',
            'content' => ['headline' => 'Welcome', 'inventory' => ['should' => 'be_stripped']],
            'is_homepage' => true,
        ])->assertOk();

        $section = CmsPage::query()->find($page['id'])->sections()->first();
        $this->assertArrayNotHasKey('inventory', $section->content);

        $this->postJson("/api/v1/staff/cms/pages/{$page['id']}/submit")->assertOk();
        $this->postJson("/api/v1/staff/cms/pages/{$page['id']}/approve")->assertOk();
        $published = $this->postJson("/api/v1/staff/cms/pages/{$page['id']}/publish")
            ->assertOk()
            ->assertJsonPath('data.workflow_status', 'published')
            ->json('data');

        $public = $this->getJson('/api/v1/cms/pages/home?locale=en')
            ->assertOk()
            ->assertJsonPath('data.seo.title', 'ShopMind Home')
            ->assertJsonPath('data.seo.canonical_url', 'https://example.test/en/home');

        $this->assertNotEmpty($public->json('data.page.sections'));

        $revisions = $this->getJson("/api/v1/staff/cms/pages/{$page['id']}/revisions")->assertOk()->json('data');
        $this->assertGreaterThanOrEqual(2, count($revisions));

        $this->postJson("/api/v1/staff/cms/pages/{$page['id']}/rollback", [
            'version' => $revisions[count($revisions) - 1]['version'],
        ])->assertOk()->assertJsonPath('data.workflow_status', 'draft');

        // BN article buying guide
        $article = $this->postJson('/api/v1/staff/cms/articles', [
            'title' => 'কিনবেন কিভাবে',
            'locale' => 'bn',
            'type' => 'buying_guide',
            'body' => 'গাইড',
            'seo_title' => 'Buying guide BN',
        ])->assertCreated()->json('data');

        $this->postJson("/api/v1/staff/cms/articles/{$article['id']}/submit")->assertOk();
        $this->postJson("/api/v1/staff/cms/articles/{$article['id']}/approve")->assertOk();
        $this->postJson("/api/v1/staff/cms/articles/{$article['id']}/publish")->assertOk();

        $this->getJson('/api/v1/cms/articles/'.$article['slug'].'?locale=bn')
            ->assertOk()
            ->assertJsonPath('data.seo.locale', 'bn');

        $this->postJson('/api/v1/staff/cms/redirects', [
            'from_path' => '/old-home',
            'to_path' => '/en/home',
            'status_code' => 301,
        ])->assertCreated();

        $this->getJson('/api/v1/cms/redirects/resolve?path=/old-home')
            ->assertOk()
            ->assertJsonPath('data.to_path', '/en/home');
    }

    public function test_promotion_engine_server_side_stacking_policy_and_flash_approval(): void
    {
        $manager = User::factory()->staff(StaffRole::Manager)->create();
        $this->actingAs($manager);

        $campaign = $this->postJson('/api/v1/staff/promotions/campaigns', [
            'name' => 'Spring Sale',
            'is_flash_sale' => true,
            'allow_coupon_stacking' => false,
            'starts_at' => now()->subHour()->toIso8601String(),
            'ends_at' => now()->addDay()->toIso8601String(),
        ])->assertCreated()->json('data');

        $this->postJson("/api/v1/staff/promotions/campaigns/{$campaign['id']}/rules", [
            'type' => 'percent_off',
            'config' => ['percent' => 10],
        ])->assertCreated();

        $this->postJson("/api/v1/staff/promotions/campaigns/{$campaign['id']}/activate")
            ->assertStatus(422)
            ->assertJsonPath('code', 'promo_not_approved');

        $this->postJson("/api/v1/staff/promotions/campaigns/{$campaign['id']}/submit")->assertOk();
        $this->postJson("/api/v1/staff/promotions/campaigns/{$campaign['id']}/approve")->assertOk();
        $this->postJson("/api/v1/staff/promotions/campaigns/{$campaign['id']}/activate")
            ->assertOk()
            ->assertJsonPath('data.status', 'active');

        $coupon = $this->postJson('/api/v1/staff/promotions/coupons', [
            'code' => 'SAVE20',
            'discount_type' => 'percent_off',
            'discount_value' => 20,
            'stackable' => false,
        ])->assertCreated()->json('data');

        $quote = $this->postJson('/api/v1/promotions/quote', [
            'subtotal_amount_minor' => Money::toMinor(10000),
            'coupon_code' => 'SAVE20',
        ])->assertOk()->json('data');

        // 20% coupon beats 10% campaign; stacking disabled → only one applied
        $this->assertFalse($quote['stacking_applied']);
        $this->assertSame(Money::toMinor(2000), $quote['discount_amount_minor']);
        $this->assertNotEmpty($quote['display_disclaimer']);
        $this->assertSame($coupon['id'], $quote['coupon']['id']);
    }

    public function test_loyalty_gift_card_store_credit_double_redemption_and_liability(): void
    {
        $manager = User::factory()->staff(StaffRole::Manager)->create();
        $customer = User::factory()->create();

        $this->actingAs($manager);
        $this->postJson('/api/v1/staff/rewards/loyalty/earn', [
            'user_id' => $customer->id,
            'points' => 500,
            'reference_type' => 'manual',
            'reference_id' => 1,
            'idempotency_key' => 'earn-1',
        ])->assertCreated();

        // idempotent earn
        $this->postJson('/api/v1/staff/rewards/loyalty/earn', [
            'user_id' => $customer->id,
            'points' => 500,
            'reference_type' => 'manual',
            'reference_id' => 1,
            'idempotency_key' => 'earn-1',
        ])->assertCreated();

        $this->assertSame(500, LoyaltyAccount::query()->where('user_id', $customer->id)->value('points_balance'));

        $this->actingAs($customer);
        $this->postJson('/api/v1/me/rewards/loyalty/burn', [
            'points' => 100,
            'reference_type' => 'order',
            'reference_id' => 9,
            'idempotency_key' => 'burn-1',
        ])->assertCreated();
        $this->postJson('/api/v1/me/rewards/loyalty/burn', [
            'points' => 100,
            'reference_type' => 'order',
            'reference_id' => 9,
            'idempotency_key' => 'burn-1',
        ])->assertCreated();
        $this->assertSame(400, LoyaltyAccount::query()->where('user_id', $customer->id)->value('points_balance'));

        $this->actingAs($manager);
        $issued = $this->postJson('/api/v1/staff/rewards/gift-cards', [
            'amount_minor' => Money::toMinor(1000),
        ])->assertCreated()->json('data');

        $code = $issued['plaintext_code'];
        $this->assertDatabaseMissing('gift_cards', ['code_hash' => $code]);

        $this->actingAs($customer);
        $this->postJson('/api/v1/me/rewards/gift-cards/redeem', [
            'code' => $code,
            'amount_minor' => Money::toMinor(400),
            'reference_type' => 'order',
            'reference_id' => 11,
            'idempotency_key' => 'gc-1',
        ])->assertOk();
        $this->postJson('/api/v1/me/rewards/gift-cards/redeem', [
            'code' => $code,
            'amount_minor' => Money::toMinor(400),
            'reference_type' => 'order',
            'reference_id' => 11,
            'idempotency_key' => 'gc-1',
        ])->assertOk();

        $this->assertSame(Money::toMinor(600), GiftCard::query()->find($issued['gift_card']['id'])->balance_amount_minor);

        $this->actingAs($manager);
        $this->postJson('/api/v1/staff/rewards/store-credit', [
            'user_id' => $customer->id,
            'amount_minor' => Money::toMinor(500),
            'reference_type' => 'return',
            'reference_id' => 3,
            'idempotency_key' => 'sc-1',
        ])->assertCreated();

        $this->assertSame(Money::toMinor(500), StoreCreditAccount::query()->where('user_id', $customer->id)->value('balance_amount_minor'));
        $this->assertTrue(RewardsLiabilityEntry::query()->exists());
    }

    public function test_referral_qualification_and_promo_reversal(): void
    {
        $referrer = User::factory()->create();
        $referee = User::factory()->create();
        $manager = User::factory()->staff(StaffRole::Manager)->create();

        $this->actingAs($referrer);
        $referral = $this->postJson('/api/v1/me/rewards/referrals')->assertCreated()->json('data');

        $this->actingAs($referee);
        $this->postJson('/api/v1/me/rewards/referrals/attach', [
            'code' => $referral['code'],
        ])->assertOk();

        $order = Order::query()->create([
            'order_number' => 'ORD-REF-1',
            'idempotency_key' => 'ref-order-1',
            'user_id' => $referee->id,
            'status' => 'placed',
            'payment_status' => 'paid',
            'fulfillment_status' => 'unfulfilled',
            'shipping_status' => 'pending',
            'currency_code' => 'BDT',
            'subtotal_amount_minor' => Money::toMinor(2000),
            'discount_amount_minor' => 0,
            'shipping_amount_minor' => 0,
            'tax_amount_minor' => 0,
            'total_amount_minor' => Money::toMinor(2000),
            'shipping_address_snapshot' => [
                'name' => 'Referee',
                'phone' => '01700000000',
                'line1' => '1 Test St',
                'district' => 'Dhaka',
                'division' => 'Dhaka',
            ],
            'placed_at' => now(),
        ]);

        app(ReferralService::class)->qualify($order);
        $this->assertSame(
            (int) config('shopmind.commerce.rewards.referral_reward_points'),
            (int) LoyaltyAccount::query()->where('user_id', $referrer->id)->value('points_balance')
        );

        // Promotion reversal audit
        PromotionApplication::query()->create([
            'application_ref' => 'PAP-TEST1',
            'order_id' => $order->id,
            'currency_code' => 'BDT',
            'discount_amount_minor' => Money::toMinor(200),
            'status' => 'applied',
            'applied_at' => now(),
            'breakdown' => [],
        ]);

        $this->actingAs($manager);
        $this->postJson('/api/v1/staff/promotions/reverse', [
            'order_number' => 'ORD-REF-1',
            'amount_minor' => Money::toMinor(200),
        ])->assertOk()->assertJsonPath('data.status', 'reversed');
    }

    public function test_support_cannot_manage_cms_or_promotions(): void
    {
        $support = User::factory()->staff(StaffRole::Support)->create();
        $this->actingAs($support);
        $this->postJson('/api/v1/staff/cms/pages', [
            'title' => 'X',
            'slug' => 'x',
        ])->assertForbidden();
        $this->postJson('/api/v1/staff/promotions/campaigns', [
            'name' => 'Nope',
        ])->assertForbidden();
    }
}
