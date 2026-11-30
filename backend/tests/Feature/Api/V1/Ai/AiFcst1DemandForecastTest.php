<?php

namespace Tests\Feature\Api\V1\Ai;

use App\Enums\StaffRole;
use App\Models\DemandForecast;
use App\Models\InventoryBalance;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\ProductVariant;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\Ai\Forecasting\DemandForecastCalculator;
use App\Services\Ai\Forecasting\DemandForecastService;
use App\Services\Ai\Forecasting\SalesDemandAggregator;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class AiFcst1DemandForecastTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'shopmind.ai.live_calls_authorized' => false,
            'shopmind.ai.forecast.enabled' => true,
            'shopmind.ai.forecast.horizons' => [7, 30, 90],
            'shopmind.ai.forecast.input_window_days' => 30,
            'shopmind.ai.forecast.min_history_days' => 3,
            'shopmind.ai.forecast.default_lead_time_days' => 7,
            'shopmind.ai.forecast.outlier_multiplier' => 3.0,
        ]);
        Http::fake();
    }

    public function test_eligibility_excludes_cancelled_unpaid_refunded_and_cancelled_qty(): void
    {
        $warehouse = Warehouse::factory()->create();
        $variant = ProductVariant::factory()->create();
        InventoryBalance::factory()->create([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'on_hand' => 20,
            'reserved' => 2,
            'incoming' => 0,
        ]);

        $this->sale($variant, $warehouse, 5, 'paid', 'paid', now()->subDays(2), 0);
        $this->sale($variant, $warehouse, 4, 'cancelled', 'paid', now()->subDays(3), 0);
        $this->sale($variant, $warehouse, 3, 'placed', 'pending', now()->subDays(4), 0);
        $this->sale($variant, $warehouse, 6, 'paid', 'refunded', now()->subDays(5), 0);
        $this->sale($variant, $warehouse, 10, 'paid', 'paid', now()->subDays(1), 4); // net 6

        $agg = app(SalesDemandAggregator::class)->dailyUnits(
            $variant->id,
            $warehouse->id,
            CarbonImmutable::now()->subDays(29)->startOfDay(),
            CarbonImmutable::now()->endOfDay(),
        );

        $this->assertSame(11, $agg['eligible_units']); // 5 + 6
        Http::assertNothingSent();
    }

    public function test_warehouse_isolation_no_cross_leakage(): void
    {
        $whA = Warehouse::factory()->create(['code' => 'WH-A']);
        $whB = Warehouse::factory()->create(['code' => 'WH-B']);
        $variant = ProductVariant::factory()->create();
        InventoryBalance::factory()->create([
            'warehouse_id' => $whA->id,
            'product_variant_id' => $variant->id,
            'on_hand' => 5,
            'reserved' => 0,
        ]);
        InventoryBalance::factory()->create([
            'warehouse_id' => $whB->id,
            'product_variant_id' => $variant->id,
            'on_hand' => 50,
            'reserved' => 0,
        ]);

        $this->sale($variant, $whA, 10, 'paid', 'paid', now()->subDays(2));
        $this->sale($variant, $whB, 40, 'paid', 'paid', now()->subDays(2));

        $service = app(DemandForecastService::class);
        $service->generateBatch($whA->id, $variant->id);

        $row = DemandForecast::query()
            ->where('product_variant_id', $variant->id)
            ->where('warehouse_id', $whA->id)
            ->where('horizon_days', 30)
            ->first();

        $this->assertNotNull($row);
        $this->assertSame(10, $row->eligible_units);
        $this->assertSame(5, $row->available_stock);
        $this->assertNotEquals(40, $row->eligible_units);
    }

    public function test_calculator_is_deterministic_and_handles_sparse_zero(): void
    {
        $calc = app(DemandForecastCalculator::class);
        $a = $calc->calculate(['2026-11-01' => 2, '2026-11-02' => 4], 10, 7, 14, 0, 7, 3, 3.0);
        $b = $calc->calculate(['2026-11-01' => 2, '2026-11-02' => 4], 10, 7, 14, 0, 7, 3, 3.0);
        $this->assertSame($a, $b);
        // Calendar window includes zero-sales days: (2+4)/10 = 0.6
        $this->assertSame(0.6, $a['avg_daily_demand']);
        $this->assertSame(5, $a['estimated_demand']);
        $this->assertTrue($a['suggested_reorder_qty'] >= 0);

        $zero = $calc->calculate([], 30, 30, 10, 0, 7, 14, 3.0);
        $this->assertSame('zero', $zero['data_quality']);
        $this->assertSame(0, $zero['estimated_demand']);
        $this->assertSame(0, $zero['suggested_reorder_qty']);
        $this->assertStringContainsString('not a confidence', $zero['uncertainty_label']);
    }

    public function test_reorder_uses_available_reserved_incoming_and_never_mutates_inventory(): void
    {
        $warehouse = Warehouse::factory()->create();
        $variant = ProductVariant::factory()->create();
        $balance = InventoryBalance::factory()->create([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'on_hand' => 12,
            'reserved' => 2,
            'incoming' => 5,
            'damaged' => 0,
            'quarantine' => 0,
            'blocked' => 0,
        ]);

        // 30 units over window → avg 1/day with window=30
        for ($i = 1; $i <= 10; $i++) {
            $this->sale($variant, $warehouse, 3, 'paid', 'paid', now()->subDays($i));
        }

        $before = $balance->fresh()->classificationSnapshot();
        app(DemandForecastService::class)->generateBatch($warehouse->id, $variant->id);
        $after = $balance->fresh()->classificationSnapshot();
        $this->assertSame($before, $after);

        $row = DemandForecast::query()
            ->where('product_variant_id', $variant->id)
            ->where('warehouse_id', $warehouse->id)
            ->where('horizon_days', 30)
            ->first();

        $this->assertNotNull($row);
        $this->assertSame(10, $row->available_stock); // 12-2
        $this->assertSame(2, $row->reserved_stock);
        $this->assertSame(5, $row->incoming_stock);
        $this->assertTrue($row->advisory_only);
        $this->assertSame('not_backtested', $row->accuracy_status);
        $this->assertNull($row->accuracy_mape);
        $this->assertSame(30, $row->eligible_units);
    }

    public function test_api_permissions_and_generate_sync(): void
    {
        $warehouse = Warehouse::factory()->create();
        $variant = ProductVariant::factory()->create();
        InventoryBalance::factory()->create([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'on_hand' => 8,
            'reserved' => 0,
        ]);
        $this->sale($variant, $warehouse, 4, 'paid', 'paid', now()->subDay());

        $this->getJson('/api/v1/staff/ai/forecasts')->assertUnauthorized();

        $support = User::factory()->staff(StaffRole::Support)->create();
        $this->actingAs($support)
            ->getJson('/api/v1/staff/ai/forecasts/meta')
            ->assertOk()
            ->assertJsonPath('data.advisory_only', true)
            ->assertJsonPath('data.accuracy_status', 'not_backtested')
            ->assertJsonPath('data.live_ai', false);

        $this->actingAs($support)
            ->postJson('/api/v1/staff/ai/forecasts/generate', ['sync' => true])
            ->assertForbidden();

        $manager = User::factory()->staff(StaffRole::Manager)->create();
        $this->actingAs($manager)
            ->postJson('/api/v1/staff/ai/forecasts/generate', [
                'sync' => true,
                'warehouse_id' => $warehouse->id,
                'product_variant_id' => $variant->id,
            ])
            ->assertOk()
            ->assertJsonPath('data.inventory_mutated', false)
            ->assertJsonPath('data.live_ai_called', false);

        $list = $this->actingAs($manager)
            ->getJson('/api/v1/staff/ai/forecasts?warehouse_id='.$warehouse->id.'&horizon_days=30')
            ->assertOk();
        $this->assertNotEmpty($list->json('data'));
        $this->assertSame('not_backtested', $list->json('meta.accuracy_status'));
        Http::assertNothingSent();
    }

    public function test_idempotent_regeneration_unchanged_hash(): void
    {
        $warehouse = Warehouse::factory()->create();
        $variant = ProductVariant::factory()->create();
        InventoryBalance::factory()->create([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'on_hand' => 15,
            'reserved' => 0,
        ]);
        $this->sale($variant, $warehouse, 5, 'paid', 'paid', now()->subDays(2));

        $service = app(DemandForecastService::class);
        $first = $service->generateBatch($warehouse->id, $variant->id);
        $second = $service->generateBatch($warehouse->id, $variant->id);
        $this->assertGreaterThan(0, $first['generated']);
        $this->assertSame(0, $second['generated']);
        $this->assertGreaterThan(0, $second['unchanged']);
        $this->assertSame(3, DemandForecast::query()->where('product_variant_id', $variant->id)->count());
    }

    private function sale(
        ProductVariant $variant,
        Warehouse $warehouse,
        int $qty,
        string $status,
        string $paymentStatus,
        $placedAt,
        int $cancelled = 0,
    ): void {
        $order = Order::factory()->create([
            'status' => $status,
            'payment_status' => $paymentStatus,
            'warehouse_id' => $warehouse->id,
            'placed_at' => $placedAt,
            'user_id' => User::factory(),
        ]);
        OrderItem::query()->create([
            'order_id' => $order->id,
            'product_variant_id' => $variant->id,
            'sku' => $variant->sku ?? 'SKU-'.$variant->id,
            'name_snapshot' => 'Forecast item',
            'quantity' => $qty,
            'quantity_allocated' => 0,
            'quantity_shipped' => 0,
            'quantity_cancelled' => $cancelled,
            'unit_price_amount_minor' => 1000,
            'line_total_amount_minor' => 1000 * $qty,
            'currency_code' => 'BDT',
        ]);
    }
}
