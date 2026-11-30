<?php

namespace App\Http\Requests\Catalog;

use App\Support\ImageReferenceRules;
use Illuminate\Foundation\Http\FormRequest;

class UpdateBrandRequest extends FormRequest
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
            'name' => ['sometimes', 'string', 'max:255'],
            'slug' => ['sometimes', 'string', 'max:255', 'alpha_dash'],
            'description' => ['nullable', 'string'],
            'logo_path' => ImageReferenceRules::rules(512),
            'website_url' => ['nullable', 'string', 'max:512', 'url'],
            'seo_title' => ['nullable', 'string', 'max:255'],
            'seo_description' => ['nullable', 'string', 'max:512'],
            'seo_keywords' => ['nullable', 'string', 'max:512'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
