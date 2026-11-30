<?php

namespace App\Http\Requests\Catalog;

use App\Http\Requests\Catalog\Concerns\ProductPimRules;
use Illuminate\Foundation\Http\FormRequest;

class StoreVariantRequest extends FormRequest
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
        return $this->variantPimFieldRules(true);
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator): void {
            $price = (int) $this->input('price_amount_minor', 0);
            $compare = $this->input('compare_at_amount_minor');
            if ($compare !== null && $compare !== '' && (int) $compare < $price) {
                $validator->errors()->add('compare_at_amount_minor', 'Compare-at price must be greater than or equal to the regular price.');
            }
        });
    }
}
