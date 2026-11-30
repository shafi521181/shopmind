<?php

namespace App\Http\Requests\Catalog;

use Illuminate\Foundation\Http\FormRequest;

class SyncAttributeValuesRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->hasPermission('catalog.manage') === true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'attribute_values' => ['required', 'array'],
            'attribute_values.*.attribute_id' => ['required', 'integer', 'exists:attributes,id'],
            'attribute_values.*.attribute_option_id' => ['nullable', 'integer', 'exists:attribute_options,id'],
            'attribute_values.*.value_text' => ['nullable', 'string', 'max:255'],
            'attribute_values.*.product_variant_id' => ['nullable', 'integer', 'exists:product_variants,id'],
        ];
    }
}
