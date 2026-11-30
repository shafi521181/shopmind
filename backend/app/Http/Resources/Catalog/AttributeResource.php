<?php

namespace App\Http\Resources\Catalog;

use App\Models\Attribute;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Attribute */
class AttributeResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'attribute_group_id' => $this->attribute_group_id,
            'code' => $this->code,
            'name' => $this->name,
            'name_translations' => $this->name_translations,
            'type' => $this->type,
            'input_type' => $this->input_type,
            'is_filterable' => (bool) $this->is_filterable,
            'is_variant_axis' => (bool) $this->is_variant_axis,
            'sort_order' => (int) ($this->sort_order ?? 0),
            'is_active' => $this->is_active ?? true,
            'product_values_count' => isset($this->product_values_count) ? (int) $this->product_values_count : null,
            'group' => $this->whenLoaded('group', fn () => $this->group ? [
                'id' => $this->group->id,
                'code' => $this->group->code,
                'name' => $this->group->name,
            ] : null),
            'options' => $this->whenLoaded('options', fn () => $this->options->map(fn ($o) => [
                'id' => $o->id,
                'value' => $o->value,
                'label' => $o->label,
                'label_translations' => $o->label_translations,
                'sort_order' => $o->sort_order,
                'is_active' => $o->is_active ?? true,
            ])->values()),
        ];
    }
}
