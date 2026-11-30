<?php

namespace App\Http\Requests\Catalog;

use Illuminate\Foundation\Http\FormRequest;

class SyncSpecificationsRequest extends FormRequest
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
            'specifications' => ['required', 'array'],
            'specifications.*.label' => ['required', 'string', 'max:255'],
            'specifications.*.value' => ['required', 'string', 'max:1000'],
            'specifications.*.group_name' => ['nullable', 'string', 'max:64'],
            'specifications.*.sort_order' => ['sometimes', 'integer', 'min:0'],
        ];
    }
}
