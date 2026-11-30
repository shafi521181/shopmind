<?php

namespace App\Services\Pos;

use App\Exceptions\DomainException;
use App\Models\PosRegister;
use App\Models\PosSale;
use App\Models\PosShift;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Support\Facades\DB;

class PosRegisterService
{
    public function __construct(
        private readonly AuditLogger $audit,
    ) {}

    /**
     * @param  array{code: string, name: string, warehouse_id?: int|null, status?: string}  $data
     */
    public function createRegister(array $data, ?User $actor = null): PosRegister
    {
        $register = PosRegister::query()->create([
            'code' => $data['code'],
            'name' => $data['name'],
            'warehouse_id' => $data['warehouse_id'] ?? null,
            'status' => $data['status'] ?? 'active',
        ]);

        $this->audit->record('pos.register.created', $register, null, $register->toArray(), $actor);

        return $register;
    }

    public function openShift(PosRegister $register, User $cashier, int $openingFloatMinor = 0): PosShift
    {
        if ($register->status !== 'active') {
            throw new DomainException('Register is not active.', 422, 'register_inactive');
        }

        $open = PosShift::query()
            ->where('pos_register_id', $register->id)
            ->where('status', 'open')
            ->exists();

        if ($open) {
            throw new DomainException('Register already has an open shift.', 422, 'shift_already_open');
        }

        $shift = PosShift::query()->create([
            'pos_register_id' => $register->id,
            'opened_by' => $cashier->id,
            'status' => 'open',
            'opening_float_amount_minor' => $openingFloatMinor,
            'currency_code' => config('shopmind.pos.default_currency', 'BDT'),
            'opened_at' => now(),
        ]);

        $this->audit->record('pos.shift.opened', $shift, null, [
            'register_id' => $register->id,
            'opening_float_amount_minor' => $openingFloatMinor,
        ], $cashier);

        return $shift->fresh(['register']);
    }

    /**
     * Close shift with cash reconciliation against expected till.
     *
     * @param  array{counted_cash_amount_minor: int, notes?: string|null}  $data
     */
    public function closeShift(PosShift $shift, array $data, User $actor): PosShift
    {
        if (! $shift->isOpen()) {
            throw new DomainException('Shift is already closed.', 422, 'shift_closed');
        }

        return DB::transaction(function () use ($shift, $data, $actor) {
            /** @var PosShift $locked */
            $locked = PosShift::query()->whereKey($shift->id)->lockForUpdate()->firstOrFail();
            if (! $locked->isOpen()) {
                return $locked;
            }

            // Include returned/exchanged sales gross; refunds subtracted via pos_returns.
            $cashSales = (int) PosSale::query()
                ->where('pos_shift_id', $locked->id)
                ->whereIn('status', ['completed', 'partially_returned', 'returned', 'exchanged'])
                ->where('payment_method', 'cash')
                ->sum('total_amount_minor');

            $refundCash = (int) DB::table('pos_returns')
                ->where('pos_shift_id', $locked->id)
                ->where('type', 'return')
                ->where(fn ($q) => $q->whereNull('refund_method')->orWhere('refund_method', 'cash'))
                ->sum('refund_amount_minor');

            $expected = (int) $locked->opening_float_amount_minor + $cashSales - $refundCash;
            $counted = (int) $data['counted_cash_amount_minor'];
            $variance = $counted - $expected;

            $locked->expected_cash_amount_minor = $expected;
            $locked->counted_cash_amount_minor = $counted;
            $locked->closing_cash_amount_minor = $counted;
            $locked->cash_variance_amount_minor = $variance;
            $locked->reconciliation_notes = $data['notes'] ?? null;
            $locked->closed_by = $actor->id;
            $locked->closed_at = now();
            $locked->status = 'closed';
            $locked->meta = [
                'cash_sales_amount_minor' => $cashSales,
                'cash_refunds_amount_minor' => $refundCash,
            ];
            $locked->save();

            $this->audit->record('pos.shift.closed', $locked, null, [
                'expected_cash_amount_minor' => $expected,
                'counted_cash_amount_minor' => $counted,
                'cash_variance_amount_minor' => $variance,
            ], $actor);

            return $locked->fresh(['register', 'sales']);
        });
    }
}
