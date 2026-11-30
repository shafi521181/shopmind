<?php

namespace Tests\Feature\Api\V1\Finance;

use App\Enums\StaffRole;
use App\Models\Company;
use App\Models\FinancePeriod;
use App\Models\GiftCard;
use App\Models\Invoice;
use App\Models\LoyaltyAccount;
use App\Models\Order;
use App\Models\PaymentTransaction;
use App\Models\PosRegister;
use App\Models\PosShift;
use App\Models\Receivable;
use App\Models\ReconciliationException;
use App\Models\StoreCreditAccount;
use App\Models\User;
use App\Support\FinanceDate;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FinanceAnalyticsPhase22Test extends TestCase
{
    use RefreshDatabase;

    public function test_settlement_import_bank_match_exception_workflow_and_masked_export(): void
    {
        $manager = User::factory()->staff(StaffRole::Manager)->create();
        $this->actingAs($manager);

        $order = Order::factory()->create([
            'total_amount_minor' => Money::toMinor(1000),
            'payment_status' => 'paid',
            'channel' => 'storefront',
            'placed_at' => FinanceDate::now(),
        ]);

        $txn = PaymentTransaction::query()->create([
            'transaction_ref' => 'TXN-TEST-1',
            'payment_attempt_id' => \App\Models\PaymentAttempt::query()->create([
                'attempt_ref' => 'ATT-1',
                'idempotency_key' => 'att-1',
                'order_id' => $order->id,
                'provider' => 'sandbox',
                'method_code' => 'sslcommerz',
                'status' => 'succeeded',
                'currency_code' => 'BDT',
                'amount_minor' => Money::toMinor(1000),
                'is_sandbox' => true,
                'attempted_at' => now(),
            ])->id,
            'order_id' => $order->id,
            'type' => 'capture',
            'status' => 'posted',
            'currency_code' => 'BDT',
            'amount_minor' => Money::toMinor(1000),
            'provider_txn_id' => 'prov-txn-100',
            'posted_at' => now(),
        ]);

        $settlement = $this->postJson('/api/v1/staff/finance/settlements/import', [
            'idempotency_key' => 'stl-imp-1',
            'provider' => 'sandbox',
            'settlement_date' => FinanceDate::now()->toDateString(),
            'gross_amount_minor' => Money::toMinor(1000),
            'fee_amount_minor' => Money::toMinor(20),
            'net_amount_minor' => Money::toMinor(980),
            'bank_reference' => 'BR-1',
            'payload' => ['card_number' => '4111111111111111', 'ok' => true],
            'lines' => [
                ['provider_txn_id' => 'prov-txn-100', 'amount_minor' => Money::toMinor(1000)],
                ['provider_txn_id' => 'missing-txn', 'amount_minor' => Money::toMinor(50)],
            ],
        ])->assertCreated()->json('data');

        $this->assertSame('partial', $settlement['reconciliation_status']);
        $this->assertArrayNotHasKey('card_number', $settlement['payload'] ?? []);

        $again = $this->postJson('/api/v1/staff/finance/settlements/import', [
            'idempotency_key' => 'stl-imp-1',
            'provider' => 'sandbox',
            'settlement_date' => FinanceDate::now()->toDateString(),
            'gross_amount_minor' => Money::toMinor(1000),
            'net_amount_minor' => Money::toMinor(980),
        ])->assertCreated()->json('data');
        $this->assertSame($settlement['id'], $again['id']);

        $import = $this->postJson('/api/v1/staff/finance/bank-statements/import', [
            'idempotency_key' => 'bank-1',
            'bank_name' => 'Demo Bank',
            'account_number' => '12345678901234',
            'statement_from' => FinanceDate::now()->toDateString(),
            'statement_to' => FinanceDate::now()->toDateString(),
            'lines' => [
                [
                    'value_date' => FinanceDate::now()->toDateString(),
                    'description' => 'Settlement BR-1',
                    'amount_minor' => Money::toMinor(980),
                    'bank_txn_ref' => 'BT-1',
                ],
                [
                    'value_date' => FinanceDate::now()->toDateString(),
                    'description' => 'Unknown credit',
                    'amount_minor' => Money::toMinor(100),
                ],
            ],
        ])->assertCreated()->json('data');

        $this->assertStringContainsString('****', $import['account_mask']);
        $this->assertStringEndsWith('1234', $import['account_mask']);

        $match = $this->postJson("/api/v1/staff/finance/bank-statements/{$import['id']}/match")
            ->assertOk()
            ->json('data');
        $this->assertSame('exception', $match['status']);

        $exceptions = $this->getJson('/api/v1/staff/finance/exceptions')->assertOk()->json('data');
        $this->assertNotEmpty($exceptions);
        $exId = $exceptions[0]['id'];

        $this->postJson("/api/v1/staff/finance/exceptions/{$exId}/investigate")->assertOk()
            ->assertJsonPath('data.status', 'investigating');
        $this->postJson("/api/v1/staff/finance/exceptions/{$exId}/resolve", [
            'status' => 'resolved',
            'notes' => 'Matched manually',
        ])->assertOk()->assertJsonPath('data.status', 'resolved');

        // Resolve remaining open exceptions so period can close
        ReconciliationException::query()->whereIn('status', ['open', 'investigating'])->each(function ($ex) use ($manager) {
            $ex->status = 'resolved';
            $ex->resolved_by = $manager->id;
            $ex->resolved_at = now();
            $ex->save();
        });

        $approval = $this->postJson('/api/v1/staff/finance/periods/close-request', [
            'period_key' => FinanceDate::periodKey(),
        ])->assertCreated()->json('data');

        $this->postJson("/api/v1/staff/finance/approvals/{$approval['id']}/decide", [
            'decision' => 'approved',
        ])->assertOk();

        $period = FinancePeriod::query()->where('period_key', FinanceDate::periodKey())->firstOrFail();
        $this->postJson("/api/v1/staff/finance/periods/{$period->id}/close")
            ->assertOk()
            ->assertJsonPath('data.status', 'closed');

        $export = $this->postJson('/api/v1/staff/finance/exports', [
            'export_type' => 'settlements',
        ])->assertCreated()->json('data');

        $show = $this->getJson("/api/v1/staff/finance/exports/{$export['id']}")
            ->assertOk()
            ->json('data');
        $this->assertTrue($show['download_available']);
        $this->assertSame('Asia/Dhaka', $show['content']['timezone']);

        $support = User::factory()->staff(StaffRole::Support)->create();
        $this->actingAs($support);
        $this->postJson('/api/v1/staff/finance/exports', ['export_type' => 'payments'])->assertForbidden();
        $this->getJson('/api/v1/staff/analytics/dashboard')->assertOk();
    }

    public function test_credit_note_receivable_liabilities_pos_recon_and_analytics_rollup(): void
    {
        $manager = User::factory()->staff(StaffRole::Manager)->create();
        $this->actingAs($manager);

        $company = Company::query()->create([
            'name' => 'Corp Co',
            'slug' => 'corp-co',
            'status' => 'active',
            'credit_limit_amount_minor' => Money::toMinor(50000),
            'credit_used_amount_minor' => Money::toMinor(2000),
            'currency_code' => 'BDT',
        ]);

        $order = Order::factory()->create([
            'company_id' => $company->id,
            'channel' => 'b2b',
            'total_amount_minor' => Money::toMinor(2000),
            'placed_at' => FinanceDate::now(),
        ]);

        $invoice = Invoice::query()->create([
            'invoice_number' => 'INV-T-1',
            'order_id' => $order->id,
            'company_id' => $company->id,
            'status' => 'issued',
            'currency_code' => 'BDT',
            'subtotal_amount_minor' => Money::toMinor(2000),
            'tax_amount_minor' => 0,
            'total_amount_minor' => Money::toMinor(2000),
            'issue_date' => FinanceDate::now()->toDateString(),
            'due_date' => FinanceDate::now()->addDays(30)->toDateString(),
            'receivable_ref' => 'AR-T-1',
        ]);

        $receivable = Receivable::query()->create([
            'invoice_id' => $invoice->id,
            'status' => 'open',
            'balance_amount_minor' => Money::toMinor(2000),
            'currency_code' => 'BDT',
        ]);

        $note = $this->postJson('/api/v1/staff/finance/credit-notes', [
            'invoice_id' => $invoice->id,
            'reason' => 'Price adjustment',
            'lines' => [
                ['description' => 'Credit', 'quantity' => 1, 'unit_amount_minor' => Money::toMinor(500)],
            ],
        ])->assertCreated()->json('data');

        $approvalId = \App\Models\FinanceApproval::query()
            ->where('subject_type', 'credit_note')
            ->where('subject_id', $note['id'])
            ->value('id');

        $this->postJson("/api/v1/staff/finance/approvals/{$approvalId}/decide", [
            'decision' => 'approved',
        ])->assertOk();

        $this->postJson("/api/v1/staff/finance/credit-notes/{$note['id']}/issue")
            ->assertOk()
            ->assertJsonPath('data.status', 'applied');

        $this->assertSame(Money::toMinor(1500), (int) $receivable->fresh()->balance_amount_minor);

        $this->postJson("/api/v1/staff/finance/receivables/{$receivable->id}/payments", [
            'amount_minor' => Money::toMinor(1500),
        ])->assertOk()->assertJsonPath('data.status', 'settled');

        GiftCard::query()->create([
            'code_hash' => hash('sha256', 'GC-TEST'),
            'currency_code' => 'BDT',
            'initial_amount_minor' => Money::toMinor(1000),
            'balance_amount_minor' => Money::toMinor(400),
            'status' => 'active',
        ]);
        StoreCreditAccount::query()->create([
            'user_id' => $manager->id,
            'currency_code' => 'BDT',
            'balance_amount_minor' => Money::toMinor(250),
        ]);
        LoyaltyAccount::query()->create([
            'user_id' => $manager->id,
            'tier_code' => 'standard',
            'points_balance' => 120,
            'status' => 'active',
        ]);

        $liab = $this->getJson('/api/v1/staff/finance/reports/liabilities')->assertOk()->json('data');
        $this->assertSame(Money::toMinor(400), $liab['gift_card_liability_minor']);
        $this->assertSame(Money::toMinor(250), $liab['store_credit_liability_minor']);
        $this->assertSame(120, $liab['loyalty_points_outstanding']);

        $register = PosRegister::query()->create([
            'code' => 'R-FIN',
            'name' => 'Till',
            'status' => 'active',
        ]);
        $shift = PosShift::query()->create([
            'pos_register_id' => $register->id,
            'opened_by' => $manager->id,
            'closed_by' => $manager->id,
            'status' => 'closed',
            'opening_float_amount_minor' => Money::toMinor(1000),
            'expected_cash_amount_minor' => Money::toMinor(1500),
            'counted_cash_amount_minor' => Money::toMinor(1400),
            'closing_cash_amount_minor' => Money::toMinor(1400),
            'cash_variance_amount_minor' => Money::toMinor(-100),
            'currency_code' => 'BDT',
            'opened_at' => now()->subHour(),
            'closed_at' => now(),
        ]);

        $posRec = $this->postJson("/api/v1/staff/finance/pos-shifts/{$shift->id}/reconcile")
            ->assertOk()
            ->json('data');
        $this->assertSame('exception', $posRec['status']);

        ReconciliationException::query()->whereIn('status', ['open', 'investigating'])->update([
            'status' => 'resolved',
            'resolved_at' => now(),
            'resolved_by' => $manager->id,
        ]);

        $dash = $this->getJson('/api/v1/staff/analytics/dashboard?channel=all')
            ->assertOk()
            ->json('data');
        $this->assertSame('Asia/Dhaka', $dash['timezone']);
        $this->assertArrayHasKey('orders_placed_count', $dash['metrics']);
        $this->assertArrayHasKey('payments_captured_amount_minor', $dash['metrics']);
        $this->assertArrayHasKey('definitions', $dash);
        $this->assertNotEmpty($dash['anti_double_count']);

        $defs = $this->getJson('/api/v1/staff/analytics/definitions')->assertOk()->json('data');
        $this->assertArrayHasKey('recognized_revenue_amount_minor', $defs);

        $run = $this->postJson('/api/v1/staff/analytics/rollups/run', [
            'date' => FinanceDate::now()->toDateString(),
        ])->assertCreated()->json('data');
        $this->assertSame('completed', $run['status']);

        $this->getJson('/api/v1/staff/analytics/rollups?metric_key=orders_placed_count')
            ->assertOk();

        $payments = $this->getJson('/api/v1/staff/finance/reports/payments')->assertOk()->json('data');
        $this->assertArrayHasKey('anti_double_count', $payments);

        $cb = $this->postJson('/api/v1/staff/finance/chargebacks', [
            'order_id' => $order->id,
            'provider' => 'sandbox',
            'amount_minor' => Money::toMinor(100),
            'reason_code' => 'fraud',
        ])->assertCreated()->json('data');

        $this->postJson("/api/v1/staff/finance/chargebacks/{$cb['id']}/resolve", [
            'status' => 'won',
        ])->assertOk()->assertJsonPath('data.status', 'won');
    }
}
