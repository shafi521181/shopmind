<?php

namespace App\Http\Controllers\Api\V1\Catalog;

use App\Exceptions\DomainException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Catalog\ReorderMediaRequest;
use App\Http\Requests\Catalog\UploadMediaRequest;
use App\Http\Resources\Catalog\ProductMediaResource;
use App\Models\CmsMediaAsset;
use App\Models\Product;
use App\Models\ProductMedia;
use App\Models\ProductVariant;
use App\Services\Catalog\MediaService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminMediaController extends Controller
{
    public function __construct(
        private readonly MediaService $media,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = ProductMedia::query()->with('product:id,name,slug,status')->latest('id');
        if ($q = $request->query('q')) {
            $query->where(function ($b) use ($q): void {
                $b->where('alt_text', 'like', "%{$q}%")
                    ->orWhere('original_filename', 'like', "%{$q}%")
                    ->orWhere('path', 'like', "%{$q}%")
                    ->orWhereHas('product', fn ($p) => $p->where('name', 'like', "%{$q}%"));
            });
        }
        if ($mime = $request->query('mime')) {
            $query->where('mime', $mime);
        }
        if ($request->filled('product_id')) {
            $query->where('product_id', (int) $request->query('product_id'));
        }
        if ($request->filled('is_primary')) {
            $query->where('is_primary', $request->boolean('is_primary'));
        }

        $perPage = min(max((int) $request->input('per_page', 24), 1), 100);
        $page = max((int) $request->input('page', 1), 1);

        return ApiResponse::data(ProductMediaResource::collection($query->paginate($perPage, ['*'], 'page', $page)));
    }

    public function update(Request $request, ProductMedia $media): JsonResponse
    {
        $data = $request->validate([
            'alt_text' => ['nullable', 'string', 'max:255'],
            'is_primary' => ['sometimes', 'boolean'],
            'product_variant_id' => ['sometimes', 'nullable', 'integer'],
        ]);

        if (array_key_exists('product_variant_id', $data) && $data['product_variant_id'] !== null) {
            $belongs = ProductVariant::query()
                ->whereKey($data['product_variant_id'])
                ->where('product_id', $media->product_id)
                ->exists();
            if (! $belongs) {
                throw new DomainException('Variant does not belong to this product.', 422, 'invalid_variant');
            }
        }

        if (! empty($data['is_primary'])) {
            ProductMedia::query()->where('product_id', $media->product_id)->update(['is_primary' => false]);
        }
        $media->fill($data)->save();

        return ApiResponse::data(new ProductMediaResource($media->fresh('product:id,name,slug,status')));
    }

    public function store(UploadMediaRequest $request, Product $product): JsonResponse
    {
        $media = $this->media->upload(
            $product,
            $request->file('file'),
            $request->validated('alt_text'),
            (bool) $request->boolean('is_primary'),
            $request->validated('product_variant_id'),
            $request->user(),
            $request->ip(),
            $request->header('X-Correlation-Id'),
        );

        return ApiResponse::data(new ProductMediaResource($media), 201);
    }

    public function attach(Request $request, Product $product): JsonResponse
    {
        $data = $request->validate([
            'source' => ['required', 'in:catalog,cms'],
            'source_media_id' => ['required', 'integer'],
            'alt_text' => ['nullable', 'string', 'max:255'],
            'is_primary' => ['sometimes', 'boolean'],
            'product_variant_id' => ['nullable', 'integer', 'exists:product_variants,id'],
        ]);

        if ($data['source'] === 'catalog') {
            $source = ProductMedia::query()->findOrFail($data['source_media_id']);
            $path = (string) $source->path;
            $filename = $source->original_filename;
            $alt = $data['alt_text'] ?? $source->alt_text;
        } else {
            $source = CmsMediaAsset::query()->findOrFail($data['source_media_id']);
            if (($source->disk ?: 'public') !== 'public') {
                throw new DomainException('This library asset is stored on a disk product media cannot copy from.', 422, 'media_source_unsupported');
            }
            $path = (string) $source->path;
            $filename = $source->filename;
            $alt = $data['alt_text'] ?? $source->alt_text;
        }

        $media = $this->media->attachExisting(
            $product,
            $path,
            $filename,
            $alt,
            (bool) ($data['is_primary'] ?? false),
            isset($data['product_variant_id']) ? (int) $data['product_variant_id'] : null,
            $request->user(),
            $request->ip(),
            $request->header('X-Correlation-Id'),
        );

        return ApiResponse::data(new ProductMediaResource($media), 201);
    }

    public function reorder(ReorderMediaRequest $request, Product $product): JsonResponse
    {
        $product = $this->media->reorder($product, $request->validated('items'));

        return ApiResponse::data(ProductMediaResource::collection($product->media));
    }

    public function destroy(Request $request, Product $product, ProductMedia $media): JsonResponse
    {
        abort_unless((int) $media->product_id === (int) $product->id, 404);

        $this->media->delete(
            $media,
            $request->user(),
            $request->ip(),
            $request->header('X-Correlation-Id'),
        );

        return ApiResponse::message('Media deleted.');
    }
}
