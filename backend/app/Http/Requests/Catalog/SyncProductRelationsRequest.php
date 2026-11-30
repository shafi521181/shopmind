<?php

namespace App\Http\Requests\Catalog;

use App\Models\ProductRelation;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SyncProductRelationsRequest extends FormRequest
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
            'relations' => ['required', 'array'],
            'relations.*.related_product_id' => ['required', 'integer', 'exists:products,id'],
            'relations.*.relation_type' => ['required', Rule::in(ProductRelation::TYPES)],
            'relations.*.sort_order' => ['nullable', 'integer', 'min:0'],
        ];
    }
}
