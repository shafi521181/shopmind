<?php

namespace App\Http\Requests\Catalog;

use App\Http\Requests\Catalog\Concerns\ProductPimRules;
use Illuminate\Foundation\Http\FormRequest;

class UpdateVariantRequest extends FormRequest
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
        return $this->variantPimFieldRules(false);
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator): void {
            if (! $this->filled('compare_at_amount_minor') || ! $this->filled('price_amount_minor')) {
                return;
            }
            if ((int) $this->input('compare_at_amount_minor') < (int) $this->input('price_amount_minor')) {
                $validator->errors()->add('compare_at_amount_minor', 'Compare-at price must be greater than or equal to the regular price.');
            }
        });
    }
}
