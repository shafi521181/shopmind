<?php

namespace App\Http\Requests\Catalog;

use Illuminate\Foundation\Http\FormRequest;

class ReorderMediaRequest extends FormRequest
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
            'items' => ['required', 'array', 'min:1'],
            'items.*.id' => ['required', 'integer', 'exists:product_media,id'],
            'items.*.sort_order' => ['sometimes', 'integer', 'min:0'],
            'items.*.is_primary' => ['sometimes', 'boolean'],
            'items.*.alt_text' => ['nullable', 'string', 'max:255'],
        ];
    }
}
