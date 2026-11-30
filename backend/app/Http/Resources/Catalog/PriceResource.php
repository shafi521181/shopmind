<?php

namespace App\Http\Resources\Catalog;

use App\Support\PricePresenter;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin object
 */
class PriceResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return PricePresenter::present(
            (int) $this->resource['amount_minor'],
            (string) ($this->resource['currency_code'] ?? 'BDT'),
            isset($this->resource['compare_at_amount_minor']) ? (int) $this->resource['compare_at_amount_minor'] : null,
        );
    }
}
