<?php

namespace App\Http\Requests\Catalog;

use App\Http\Requests\Catalog\Concerns\ProductPimRules;
use Illuminate\Foundation\Http\FormRequest;

class UpdateProductRequest extends FormRequest
{
    use ProductPimRules;

    public function authorize(): bool
    {
        return $this->user()?->hasPermission('catalog.manage') === true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return array_merge(
            $this->productPimFieldRules(false),
            $this->productNestedCollectionRules(),
        );
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator): void {
            $price = $this->input('price_amount_minor');
            $compare = $this->input('compare_at_amount_minor');
            // Product-level compare not used; kept for future nested payloads.
            if ($compare !== null && $price !== null && (int) $compare < (int) $price) {
                // noop at product level
            }
        });
    }
}
