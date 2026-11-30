<?php

namespace App\Services\Finance;

use App\Exceptions\DomainException;
use App\Models\Company;
use Illuminate\Support\Facades\DB;

/**
 * Credit-limit validation for corporate orders/invoices.
 * Does not create a separate financial ledger — updates company exposure counters.
 */
class CreditLimitService
{
    public function assertWithinLimit(Company $company, int $additionalAmountMinor): void
    {
        if (! config('shopmind.b2b.enforce_credit_limit', true)) {
            return;
        }

        $limit = (int) $company->credit_limit_amount_minor;
        if ($limit <= 0) {
            // Zero means no credit facility — cash/prepaid only for B2B conversion.
            throw new DomainException(
                'Company has no credit facility. Convert only with explicit payment or raise credit limit.',
                422,
                'credit_limit_none',
            );
        }

        $used = (int) $company->credit_used_amount_minor;
        if ($used + $additionalAmountMinor > $limit) {
            throw new DomainException(
                'Order would exceed company credit limit.',
                422,
                'credit_limit_exceeded',
                [
                    'credit_limit_amount_minor' => $limit,
                    'credit_used_amount_minor' => $used,
                    'requested_amount_minor' => $additionalAmountMinor,
                    'available_amount_minor' => max(0, $limit - $used),
                ],
            );
        }
    }

    public function reserveExposure(Company $company, int $amountMinor): Company
    {
        return DB::transaction(function () use ($company, $amountMinor) {
            $locked = Company::query()->whereKey($company->id)->lockForUpdate()->firstOrFail();
            $this->assertWithinLimit($locked, $amountMinor);
            $locked->credit_used_amount_minor = (int) $locked->credit_used_amount_minor + $amountMinor;
            $locked->save();

            return $locked->fresh();
        });
    }

    public function releaseExposure(Company $company, int $amountMinor): Company
    {
        return DB::transaction(function () use ($company, $amountMinor) {
            $locked = Company::query()->whereKey($company->id)->lockForUpdate()->firstOrFail();
            $locked->credit_used_amount_minor = max(0, (int) $locked->credit_used_amount_minor - $amountMinor);
            $locked->save();

            return $locked->fresh();
        });
    }

    public function setLimit(Company $company, int $limitMinor): Company
    {
        if ($limitMinor < 0) {
            throw new DomainException('Credit limit cannot be negative.', 422, 'invalid_credit_limit');
        }
        if ($limitMinor < (int) $company->credit_used_amount_minor) {
            throw new DomainException('Credit limit below current exposure.', 422, 'credit_limit_below_used');
        }
        $company->credit_limit_amount_minor = $limitMinor;
        $company->save();

        return $company->fresh();
    }
}
