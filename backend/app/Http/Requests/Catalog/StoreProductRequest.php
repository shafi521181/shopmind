<?php

namespace App\Http\Requests\Catalog;

use App\Http\Requests\Catalog\Concerns\ProductPimRules;
use Illuminate\Foundation\Http\FormRequest;

class StoreProductRequest extends FormRequest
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
        $variantRules = collect($this->variantPimFieldRules(false))
            ->mapWithKeys(function (array $rules, string $key): array {
                if (in_array($key, ['sku', 'name', 'price_amount_minor'], true)) {
                    $rules = array_values(array_filter($rules, fn ($r) => $r !== 'sometimes'));
                    array_unshift($rules, 'required_with:variants');
                }

                return ["variants.*.{$key}" => $rules];
            })
            ->all();

        return array_merge(
            $this->productPimFieldRules(true),
            ['variants' => ['sometimes', 'array']],
            $this->productNestedCollectionRules(),
            $variantRules,
        );
    }
}
