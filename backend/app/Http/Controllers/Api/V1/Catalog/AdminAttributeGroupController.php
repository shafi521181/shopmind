<?php

namespace App\Http\Controllers\Api\V1\Catalog;

use App\Http\Controllers\Controller;
use App\Models\AttributeGroup;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class AdminAttributeGroupController extends Controller
{
    public function index(): JsonResponse
    {
        $groups = AttributeGroup::query()
            ->withCount('attributes')
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();

        return ApiResponse::data($groups);
    }

    public function store(Request $request): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('catalog.manage'), 403);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'code' => ['nullable', 'string', 'max:64', 'alpha_dash', 'unique:attribute_groups,code'],
            'sort_order' => ['sometimes', 'integer', 'min:0'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $code = Str::snake($data['code'] ?? $data['name']);
        if (AttributeGroup::query()->where('code', $code)->exists()) {
            return response()->json(['message' => 'Attribute group code already exists.', 'code' => 'group_code_taken'], 422);
        }

        $group = AttributeGroup::query()->create([
            'code' => $code,
            'name' => $data['name'],
            'sort_order' => (int) ($data['sort_order'] ?? 0),
            'is_active' => (bool) ($data['is_active'] ?? true),
        ]);

        return ApiResponse::data($group, 201);
    }

    public function update(Request $request, AttributeGroup $attributeGroup): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('catalog.manage'), 403);
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:120'],
            'sort_order' => ['sometimes', 'integer', 'min:0'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $attributeGroup->fill($data)->save();

        return ApiResponse::data($attributeGroup->fresh());
    }

    public function destroy(Request $request, AttributeGroup $attributeGroup): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('catalog.manage'), 403);
        $attributeGroup->delete();

        return ApiResponse::message('Attribute group deleted.');
    }
}
