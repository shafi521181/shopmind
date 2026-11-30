<?php

namespace Tests\Feature\Api\V1\Admin;

use App\Enums\CartStatus;
use App\Enums\StaffRole;
use App\Models\AiIncident;
use App\Models\AiSearchIntent;
use App\Models\AiUsageLog;
use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Category;
use App\Models\CmsMediaAsset;
use App\Models\CmsMediaUsage;
use App\Models\CmsPage;
use App\Models\ConsentRecord;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\PaymentAttempt;
use App\Models\PaymentTransaction;
use App\Models\Permission;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Role;
use App\Models\User;
use App\Support\Money;
use Database\Seeders\RbacSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class M7PlatformOperationsTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): User
    {
        $this->seed(RbacSeeder::class);
        $admin = User::factory()->staff(StaffRole::Admin)->create();
        $role = Role::query()->where('slug', 'admin')->first();
        if ($role) {
            $admin->roles()->sync([$role->id]);
        }

        return $admin;
    }

    private function manager(): User
    {
        $this->seed(RbacSeeder::class);
        $manager = User::factory()->staff(StaffRole::Manager)->create();
        $role = Role::query()->where('slug', 'manager')->first();
        if ($role) {
            $manager->roles()->sync([$role->id]);
        }

        return $manager;
    }

    public function test_analytics_excludes_cancelled_and_refunded_orders_and_exports_csv(): void
    {
        $admin = $this->admin();
        $manager = $this->manager();
        $customer = User::factory()->create();
        $category = Category::factory()->create(['name' => 'Audio']);
        $product = Product::factory()->create(['category_id' => $category->id, 'name' => 'Studio Buds']);
        $variant = ProductVariant::factory()->create([
            'product_id' => $product->id,
            'sku' => 'M7-AUD-01',
            'price_amount_minor' => Money::toMinor(1200),
            'is_default' => true,
        ]);

        // Valid paid order: should count
        $valid = Order::factory()->create([
            'user_id' => $customer->id,
            'status' => 'delivered',
            'payment_status' => 'paid',
            'channel' => 'storefront',
            'total_amount_minor' => Money::toMinor(1200),
            'placed_at' => now(),
        ]);
        OrderItem::query()->create([
            'order_id' => $valid->id,
            'product_variant_id' => $variant->id,
            'sku' => $variant->sku,
            'name_snapshot' => $variant->name,
            'quantity' => 1,
            'unit_price_amount_minor' => Money::toMinor(1200),
            'line_total_amount_minor' => Money::toMinor(1200),
            'currency_code' => 'BDT',
        ]);

        // Cancelled & refunded orders: must be excluded
        Order::factory()->create([
            'user_id' => $customer->id,
            'status' => 'cancelled',
            'payment_status' => 'pending',
            'channel' => 'storefront',
            'total_amount_minor' => Money::toMinor(9999),
            'placed_at' => now(),
        ]);
        Order::factory()->create([
            'user_id' => $customer->id,
            'status' => 'returned',
            'payment_status' => 'refunded',
            'channel' => 'storefront',
            'total_amount_minor' => Money::toMinor(5000),
            'placed_at' => now(),
        ]);

        $attempt = PaymentAttempt::query()->create([
            'attempt_ref' => 'ATT-M7-1',
            'idempotency_key' => 'm7-att-1',
            'order_id' => $valid->id,
            'provider' => 'sandbox',
            'method_code' => 'cod',
            'status' => 'succeeded',
            'currency_code' => 'BDT',
            'amount_minor' => Money::toMinor(1200),
            'is_sandbox' => true,
            'attempted_at' => now(),
        ]);
        PaymentTransaction::query()->create([
            'transaction_ref' => 'TXN-M7-CAP',
            'payment_attempt_id' => $attempt->id,
            'order_id' => $valid->id,
            'type' => 'capture',
            'status' => 'posted',
            'currency_code' => 'BDT',
            'amount_minor' => Money::toMinor(1200),
            'posted_at' => now(),
        ]);

        $this->actingAs($admin);
        $res = $this->getJson('/api/v1/staff/analytics/dashboard?channel=storefront&compare_from='.now()->subDays(60)->toDateString().'&compare_to='.now()->subDays(31)->toDateString())
            ->assertOk();

        $res->assertJsonPath('data.metrics.orders_placed_count', 1)
            ->assertJsonPath('data.metrics.orders_placed_gmv_minor', Money::toMinor(1200))
            ->assertJsonPath('data.metrics.recognized_revenue_amount_minor', Money::toMinor(1200))
            ->assertJsonPath('data.product_performance.0.sku', 'M7-AUD-01')
            ->assertJsonPath('data.category_performance.0.category_name', 'Audio');

        $this->getJson('/api/v1/staff/analytics/job-runs')->assertOk();

        // Support lacks analytics.export -> 403
        $support = User::factory()->staff(StaffRole::Support)->create();
        $this->actingAs($support);
        $this->get('/api/v1/staff/analytics/export.csv')->assertForbidden();

        // Admin exports CSV -> 200
        $this->actingAs($admin);
        $csvRes = $this->get('/api/v1/staff/analytics/export.csv');
        $csvRes->assertOk();
        $this->assertStringContainsString('orders_placed_count', $csvRes->streamedContent());
    }

    public function test_marketing_rewards_config_gift_card_ledger_and_consent_gated_recovery(): void
    {
        $admin = $this->admin();
        $this->actingAs($admin);

        // Rewards config save & verify
        $this->patchJson('/api/v1/staff/rewards/config', [
            'loyalty_enabled' => true,
            'points_per_100_minor' => 5,
            'referral_reward_points' => 250,
        ])->assertOk()->assertJsonPath('data.points_per_100_minor', 5);

        $this->getJson('/api/v1/staff/rewards/config')
            ->assertOk()
            ->assertJsonPath('data.referral_reward_points', 250);

        // Gift card issue, ledger & deactivate
        $gc = $this->postJson('/api/v1/staff/rewards/gift-cards', [
            'amount_minor' => Money::toMinor(500),
        ])->assertCreated()->json('data.gift_card');

        $this->getJson("/api/v1/staff/rewards/gift-cards/{$gc['id']}/ledger")->assertOk();
        $this->postJson("/api/v1/staff/rewards/gift-cards/{$gc['id']}/deactivate")
            ->assertOk()
            ->assertJsonPath('data.status', 'disabled');

        // Abandoned cart consent enforcement
        $customer = User::factory()->create();
        $product = Product::factory()->create();
        $variant = ProductVariant::factory()->create(['product_id' => $product->id, 'price_amount_minor' => Money::toMinor(400), 'is_default' => true]);
        $cart = Cart::query()->create([
            'cart_token' => 'cart-m7-test-1',
            'user_id' => $customer->id,
            'status' => CartStatus::Open,
            'currency_code' => 'BDT',
        ]);
        CartItem::query()->create([
            'cart_id' => $cart->id,
            'product_variant_id' => $variant->id,
            'quantity' => 2,
            'unit_price_amount_minor' => Money::toMinor(400),
        ]);
        $cart->forceFill(['updated_at' => now()->subHours(48)])->save();

        // Blocked without marketing_email consent
        $this->postJson("/api/v1/staff/rewards/abandoned-carts/{$cart->id}/recovery")
            ->assertStatus(422);

        // Grant consent -> recovery succeeds
        ConsentRecord::query()->create([
            'user_id' => $customer->id,
            'purpose' => 'marketing_email',
            'status' => 'granted',
            'source' => 'profile',
            'captured_at' => now(),
        ]);

        // ABANDON-1: sync queue delivers immediately via mock transport → status sent
        $this->postJson("/api/v1/staff/rewards/abandoned-carts/{$cart->id}/recovery")
            ->assertOk()
            ->assertJsonPath('data.recovery_status', 'sent')
            ->assertJsonPath('data.recovery_attempts', 1);
    }

    public function test_ai_operations_center_config_usage_intents_and_incidents_without_secrets(): void
    {
        $admin = $this->admin();
        $customer = User::factory()->create();

        // Customer lacks staff/ai.view -> forbidden
        $this->actingAs($customer);
        $this->getJson('/api/v1/staff/ai/config')->assertForbidden();

        // Support lacks ai.manage -> cannot toggle AI features
        $support = User::factory()->staff(StaffRole::Support)->create();
        $this->actingAs($support);
        $this->patchJson('/api/v1/staff/ai/config', ['assistant_enabled' => false])->assertForbidden();

        $this->actingAs($admin);
        $cfg = $this->getJson('/api/v1/staff/ai/config')->assertOk()->json('data');
        $this->assertArrayNotHasKey('api_key', $cfg['openai']);
        $this->assertArrayNotHasKey('secret', $cfg);

        $this->patchJson('/api/v1/staff/ai/config', [
            'assistant_enabled' => false,
            'semantic_search_enabled' => true,
        ])->assertOk()->assertJsonPath('data.features.assistant_enabled', false);

        AiUsageLog::query()->create([
            'request_id' => 'req-m7-1',
            'endpoint' => 'assistant.chat',
            'provider' => 'openai',
            'model' => 'gpt-4o-mini',
            'status' => 'ok',
            'latency_ms' => 110,
            'prompt_tokens' => 45,
            'completion_tokens' => 25,
            'occurred_at' => now(),
        ]);
        AiSearchIntent::query()->create([
            'raw_query' => 'wireless earbuds',
            'locale' => 'en',
            'extracted' => ['category' => 'audio', 'query' => 'wireless earbuds'],
            'mapped_filters' => ['category' => 'audio'],
            'source' => 'rules',
        ]);
        $incident = AiIncident::query()->create([
            'incident_ref' => 'INC-M7-1',
            'severity' => 'medium',
            'category' => 'provider_timeout',
            'status' => 'open',
            'summary' => 'Upstream model timeout',
        ]);

        $this->getJson('/api/v1/staff/ai/usage/summary')
            ->assertOk()
            ->assertJsonPath('data.total_requests', 1)
            ->assertJsonPath('data.prompt_tokens_total', 45);
        $this->getJson('/api/v1/staff/ai/search-intents')->assertOk();
        $this->getJson('/api/v1/staff/ai/catalog-drafts')->assertOk();
        $this->postJson("/api/v1/staff/ai/incidents/{$incident->id}", [
            'status' => 'resolved',
            'resolution_note' => 'Verified fallback mode',
        ])->assertOk()->assertJsonPath('data.status', 'resolved');
    }

    public function test_rbac_privilege_escalation_last_admin_and_staff_security(): void
    {
        $admin = $this->admin();
        $manager = $this->manager();

        // Manager lacks settings.manage -> forbidden on RBAC role mutations
        $this->actingAs($manager);
        $this->postJson('/api/v1/staff/rbac/roles', ['name' => 'Rogue Role'])->assertForbidden();

        // Non-admin cannot invite/promote admin (privilege escalation)
        $suspendRole = Role::query()->create(['name' => 'HR Suspend', 'slug' => 'hr-suspend']);
        $suspendPerm = Permission::query()->where('slug', 'users.suspend')->firstOrFail();
        $suspendRole->permissions()->sync([$suspendPerm->id]);
        $hrManager = User::factory()->staff(StaffRole::Manager)->create();
        $hrManager->roles()->sync([$suspendRole->id]);

        $this->actingAs($hrManager);
        $this->postJson('/api/v1/staff/invitations', [
            'email' => 'escalate@shopmind.local',
            'staff_role' => 'admin',
        ])->assertForbidden();

        // Cannot suspend the last active admin (even with users.suspend)
        $this->postJson("/api/v1/staff/users/{$admin->id}/suspend", ['reason' => 'Lockout test'])
            ->assertStatus(422);

        // Admin tests role CRUD & system protection
        $this->actingAs($admin);
        $customRole = $this->postJson('/api/v1/staff/rbac/roles', [
            'name' => 'Content Merchandiser',
            'permissions' => ['cms.view', 'catalog.manage'],
        ])->assertCreated()->json('data');

        // Cannot delete system role
        $systemAdminRole = Role::query()->where('slug', 'admin')->firstOrFail();
        $this->deleteJson("/api/v1/staff/rbac/roles/{$systemAdminRole->id}")->assertStatus(422);

        // Delete unassigned custom role succeeds
        $this->deleteJson("/api/v1/staff/rbac/roles/{$customRole['id']}")
            ->assertOk()
            ->assertJsonPath('data.deleted', true);

        $secondAdmin = User::factory()->staff(StaffRole::Admin)->create();
        $this->actingAs($secondAdmin);
        $this->patchJson("/api/v1/staff/users/{$secondAdmin->id}", ['staff_role' => 'manager'])
            ->assertStatus(422);

        // Staff profile returns recent activity without password hash
        $profile = $this->actingAs($admin)->getJson("/api/v1/staff/users/{$manager->id}")->assertOk()->json('data');
        $this->assertArrayNotHasKey('password', $profile);
        $this->assertArrayHasKey('permissions', $profile);
    }

    public function test_settings_rollback_media_seo_notifications_and_health(): void
    {
        Storage::fake('public');
        $admin = $this->admin();
        $this->actingAs($admin);

        // Settings create -> update -> rollback
        $this->putJson('/api/v1/staff/settings', [
            'group' => 'seo',
            'key' => 'default_title',
            'value' => 'Initial Title',
        ])->assertOk();
        $this->putJson('/api/v1/staff/settings', [
            'group' => 'seo',
            'key' => 'default_title',
            'value' => 'Updated Title',
        ])->assertOk();

        $revisions = $this->getJson('/api/v1/staff/config-revisions')->assertOk()->json('data.data');
        $latestRevId = $revisions[0]['id'];
        $this->postJson("/api/v1/staff/config-revisions/{$latestRevId}/rollback")->assertOk();

        $this->getJson('/api/v1/cms/seo/settings')
            ->assertOk()
            ->assertJsonPath('data.default_title', 'Initial Title');

        // Catalog Media upload + filter + metadata edit
        $product = Product::factory()->create(['name' => 'Camera Pro']);
        $uploaded = $this->post('/api/v1/staff/catalog/products/'.$product->id.'/media', [
            'file' => UploadedFile::fake()->image('camera.jpg', 400, 400),
            'alt_text' => 'Front view',
        ])->assertCreated()->json('data');

        $this->getJson('/api/v1/staff/catalog/media?q=camera')
            ->assertOk()
            ->assertJsonPath('data.0.id', $uploaded['id']);
        $this->patchJson("/api/v1/staff/catalog/media/{$uploaded['id']}", ['alt_text' => 'Hero front angle'])
            ->assertOk()
            ->assertJsonPath('data.alt_text', 'Hero front angle');

        // CMS Media deletion blocked when used by published page
        $asset = CmsMediaAsset::query()->create([
            'disk' => 'public',
            'path' => 'cms/hero.jpg',
            'filename' => 'hero.jpg',
            'mime' => 'image/jpeg',
        ]);
        $page = CmsPage::query()->create([
            'title' => 'Landing',
            'slug' => 'landing-m7',
            'locale' => 'en',
            'status' => 'published',
            'workflow_status' => 'published',
        ]);
        CmsMediaUsage::query()->create([
            'cms_media_asset_id' => $asset->id,
            'usable_type' => CmsPage::class,
            'usable_id' => $page->id,
            'field_key' => 'hero',
        ]);
        $this->deleteJson("/api/v1/staff/cms/media/{$asset->id}")->assertStatus(422);

        // SEO unsafe external redirect & loop detection
        $this->postJson('/api/v1/staff/cms/redirects', [
            'from_path' => '/bad',
            'to_path' => 'https://evil.example/phish',
            'status_code' => 301,
        ])->assertStatus(422);

        $this->postJson('/api/v1/staff/cms/redirects', [
            'from_path' => '/alpha',
            'to_path' => '/beta',
            'status_code' => 301,
        ])->assertCreated();
        $this->postJson('/api/v1/staff/cms/redirects', [
            'from_path' => '/beta',
            'to_path' => '/alpha',
            'status_code' => 301,
        ])->assertStatus(422);

        $this->getJson('/api/v1/staff/seo/audit')
            ->assertOk()
            ->assertJsonPath('data.summary.active_redirects', 1);

        // Notifications, Health & Audit Explorer
        $this->getJson('/api/v1/staff/notification-logs')->assertOk();
        $this->getJson('/api/v1/staff/notifications/my')->assertOk();
        $this->getJson('/api/v1/staff/system-health')
            ->assertOk()
            ->assertJsonPath('data.database', 'ok')
            ->assertJsonPath('data.currency', 'BDT');
        $this->getJson('/api/v1/staff/audit-events?q=settings')
            ->assertOk()
            ->assertJsonPath('meta.immutable', true);
    }
}
