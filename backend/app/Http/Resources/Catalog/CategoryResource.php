<?php

namespace App\Http\Resources\Catalog;

use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Category */
class CategoryResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'parent_id' => $this->parent_id,
            'name' => $this->name,
            'slug' => $this->slug,
            'description' => $this->description,
            'image_path' => $this->image_path,
            'seo_title' => $this->seo_title,
            'seo_description' => $this->seo_description,
            'seo_keywords' => $this->seo_keywords,
            'sort_order' => $this->sort_order,
            'is_active' => $this->is_active,
            'show_on_homepage' => $this->show_on_homepage,
            'products_count' => isset($this->products_count) ? (int) $this->products_count : null,
            'parent' => $this->whenLoaded('parent', fn () => $this->parent ? [
                'id' => $this->parent->id,
                'name' => $this->parent->name,
                'slug' => $this->parent->slug,
            ] : null),
            'children' => CategoryResource::collection($this->whenLoaded('children')),
            'specification_templates' => $this->whenLoaded('specificationTemplates', fn () => $this->specificationTemplates->map(fn ($t) => [
                'id' => $t->id,
                'group_name' => $t->group_name,
                'label' => $t->label,
                'value_type' => $t->value_type,
                'is_required' => $t->is_required,
                'sort_order' => $t->sort_order,
            ])->values()),
            'attributes' => $this->whenLoaded('attributes', fn () => $this->attributes->map(fn ($a) => [
                'id' => $a->id,
                'code' => $a->code,
                'name' => $a->name,
                'type' => $a->type,
                'is_required' => (bool) $a->pivot->is_required,
                'sort_order' => $a->pivot->sort_order,
            ])->values()),
        ];
    }
}
