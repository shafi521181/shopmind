<?php

namespace App\Http\Requests\Catalog;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreAttributeRequest extends FormRequest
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
            'name' => ['required', 'string', 'max:255'],
            'name_translations' => ['sometimes', 'nullable', 'array'],
            'name_translations.bn' => ['nullable', 'string', 'max:255'],
            'code' => ['nullable', 'string', 'max:64', 'alpha_dash'],
            'attribute_group_id' => ['nullable', 'integer', 'exists:attribute_groups,id'],
            'type' => ['required', Rule::in(['enum', 'text', 'boolean', 'number'])],
            'input_type' => ['nullable', Rule::in(['select', 'multiselect', 'swatch', 'radio', 'text', 'number', 'checkbox'])],
            'is_filterable' => ['sometimes', 'boolean'],
            'is_variant_axis' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0'],
            'is_active' => ['sometimes', 'boolean'],
            'options' => ['sometimes', 'array'],
            'options.*.value' => ['required_with:options', 'string', 'max:128'],
            'options.*.label' => ['required_with:options', 'string', 'max:255'],
            'options.*.sort_order' => ['sometimes', 'integer', 'min:0'],
        ];
    }
}
