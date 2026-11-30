<?php

namespace App\Http\Requests\Catalog;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SyncCategoryTemplatesRequest extends FormRequest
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
            'templates' => ['required', 'array'],
            'templates.*.label' => ['required', 'string', 'max:255'],
            'templates.*.group_name' => ['nullable', 'string', 'max:64'],
            'templates.*.value_type' => ['sometimes', Rule::in(['text', 'number', 'boolean'])],
            'templates.*.is_required' => ['sometimes', 'boolean'],
            'templates.*.sort_order' => ['sometimes', 'integer', 'min:0'],
        ];
    }
}
