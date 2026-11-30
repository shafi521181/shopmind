<?php

namespace App\Http\Requests\Catalog;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class BulkUpdateProductsRequest extends FormRequest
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
            'idempotency_key' => ['required', 'string', 'max:128'],
            'updates' => ['required', 'array', 'min:1', 'max:500'],
            'updates.*.id' => ['required', 'integer', 'exists:products,id'],
            'updates.*.fields' => ['required', 'array', 'min:1'],
            'updates.*.fields.name' => ['sometimes', 'string', 'max:255'],
            'updates.*.fields.summary' => ['nullable', 'string', 'max:1000'],
            'updates.*.fields.description' => ['nullable', 'string'],
            'updates.*.fields.is_featured' => ['sometimes', 'boolean'],
            'updates.*.fields.seo_title' => ['nullable', 'string', 'max:255'],
            'updates.*.fields.seo_description' => ['nullable', 'string', 'max:512'],
            'updates.*.fields.seo_keywords' => ['nullable', 'string', 'max:512'],
            'updates.*.fields.brand_id' => ['nullable', 'integer', 'exists:brands,id'],
            'updates.*.fields.category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'updates.*.fields.status' => ['sometimes', Rule::in(['draft', 'published', 'archived'])],
        ];
    }
}
