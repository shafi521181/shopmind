<?php

namespace App\Http\Controllers\Api\V1\Catalog;

use App\Http\Controllers\Controller;
use App\Models\Attribute;
use App\Models\AttributeOption;
use App\Services\Catalog\AttributeService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminAttributeValueController extends Controller
{
    public function __construct(
        private readonly AttributeService $attributes,
    ) {}

    public function index(Attribute $attribute): JsonResponse
    {
        return ApiResponse::data([
            'attribute' => [
                'id' => $attribute->id,
                'code' => $attribute->code,
                'name' => $attribute->name,
                'name_translations' => $attribute->name_translations,
                'type' => $attribute->type,
                'is_variant_axis' => (bool) $attribute->is_variant_axis,
                'is_active' => $attribute->is_active ?? true,
            ],
            'values' => $this->attributes->values($attribute)->map(fn (AttributeOption $o) => self::present($o))->values(),
        ]);
    }

    public function store(Request $request, Attribute $attribute): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('catalog.manage'), 403);
        $data = $request->validate([
            'label' => ['required', 'string', 'max:255'],
            'value' => ['nullable', 'string', 'max:120'],
            'label_translations' => ['sometimes', 'nullable', 'array'],
            'label_translations.bn' => ['nullable', 'string', 'max:255'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $option = $this->attributes->createValue($attribute, $data, $request->user(), $request->ip(), $request->header('X-Correlation-Id'));

        return ApiResponse::data(self::present($option), 201);
    }

    public function update(Request $request, Attribute $attribute, AttributeOption $value): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('catalog.manage'), 403);
        $data = $request->validate([
            'label' => ['sometimes', 'required', 'string', 'max:255'],
            'value' => ['sometimes', 'string', 'max:120'],
            'label_translations' => ['sometimes', 'nullable', 'array'],
            'label_translations.bn' => ['nullable', 'string', 'max:255'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $option = $this->attributes->updateValue($attribute, $value, $data, $request->user(), $request->ip(), $request->header('X-Correlation-Id'));

        return ApiResponse::data(self::present($option));
    }

    public function destroy(Request $request, Attribute $attribute, AttributeOption $value): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('catalog.manage'), 403);
        $this->attributes->deleteValue($attribute, $value, $request->user(), $request->ip(), $request->header('X-Correlation-Id'));

        return ApiResponse::message('Value deleted.');
    }

    public function reorder(Request $request, Attribute $attribute): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('catalog.manage'), 403);
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['integer'],
        ]);

        $this->attributes->reorderValues($attribute, $data['ids']);

        return ApiResponse::data($this->attributes->values($attribute)->map(fn (AttributeOption $o) => self::present($o))->values());
    }

    /**
     * @return array<string, mixed>
     */
    public static function present(AttributeOption $o): array
    {
        return [
            'id' => $o->id,
            'attribute_id' => $o->attribute_id,
            'value' => $o->value,
            'label' => $o->label,
            'label_translations' => $o->label_translations,
            'sort_order' => (int) $o->sort_order,
            'is_active' => $o->is_active ?? true,
            'products_count' => $o->getAttribute('products_count') !== null ? (int) $o->getAttribute('products_count') : null,
            'variants_count' => $o->getAttribute('variants_count') !== null ? (int) $o->getAttribute('variants_count') : null,
        ];
    }
}
