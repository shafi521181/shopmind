<?php

namespace App\Services\Catalog;

use App\Exceptions\DomainException;
use App\Models\Product;
use App\Models\ProductMedia;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Services\Search\Visual\VisualSearchService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class MediaService
{
    public const ALLOWED_MIMES = ['image/jpeg', 'image/png', 'image/webp'];

    public const MAX_BYTES = 5_242_880; // 5 MB

    public function __construct(
        private readonly AuditLogger $audit,
    ) {}

    public function upload(
        Product $product,
        UploadedFile $file,
        ?string $altText = null,
        bool $isPrimary = false,
        ?int $variantId = null,
        ?User $actor = null,
        ?string $ip = null,
        ?string $correlationId = null,
    ): ProductMedia {
        $this->validateFile($file);

        if ($variantId !== null) {
            $belongs = $product->variants()->whereKey($variantId)->exists();
            if (! $belongs) {
                throw new DomainException('Variant does not belong to this product.', 422, 'invalid_variant');
            }
        }

        return DB::transaction(function () use ($product, $file, $altText, $isPrimary, $variantId, $actor, $ip, $correlationId) {
            $dir = 'catalog/products/'.$product->id;
            // Extension derived from validated MIME — never trust client original filename.
            $filename = Str::uuid()->toString().'.'.$this->extensionForMime((string) $file->getMimeType());
            $path = $file->storeAs($dir, $filename, 'public');

            if ($isPrimary) {
                $product->media()->update(['is_primary' => false]);
            }

            $sort = (int) $product->media()->max('sort_order') + 1;
            $mime = (string) $file->getMimeType();
            $width = null;
            $height = null;
            if (function_exists('getimagesize') && $file->getRealPath()) {
                $info = @getimagesize($file->getRealPath());
                if (is_array($info)) {
                    $width = $info[0] ?? null;
                    $height = $info[1] ?? null;
                }
            }

            $media = ProductMedia::query()->create([
                'product_id' => $product->id,
                'product_variant_id' => $variantId,
                'path' => $path,
                'original_filename' => $file->getClientOriginalName(),
                'mime' => $mime,
                'size_bytes' => $file->getSize(),
                'width' => $width,
                'height' => $height,
                'alt_text' => $altText,
                'kind' => 'image',
                'sort_order' => $sort,
                'is_primary' => $isPrimary || ! $product->media()->where('is_primary', true)->exists(),
            ]);

            $this->audit->record(
                action: 'catalog.media.uploaded',
                subject: $media,
                before: null,
                after: ['id' => $media->id, 'path' => $media->path, 'product_id' => $product->id],
                actor: $actor,
                ipAddress: $ip,
                correlationId: $correlationId,
            );

            app(VisualSearchService::class)->queueIndex($product->id);

            return $media;
        });
    }

    /**
     * Attach an existing library image (another product's media or a CMS asset) to this product.
     * The file is copied so the product owns its row; removing it later never touches the source asset.
     */
    public function attachExisting(
        Product $product,
        string $sourcePath,
        ?string $originalFilename,
        ?string $altText = null,
        bool $isPrimary = false,
        ?int $variantId = null,
        ?User $actor = null,
        ?string $ip = null,
        ?string $correlationId = null,
    ): ProductMedia {
        $disk = Storage::disk('public');
        if ($sourcePath === '' || str_contains($sourcePath, '..') || ! $disk->exists($sourcePath)) {
            throw new DomainException('Selected library image is not available on storage.', 422, 'media_source_missing');
        }

        $mime = (string) $disk->mimeType($sourcePath);
        if (! in_array($mime, self::ALLOWED_MIMES, true)) {
            throw new DomainException('Only JPEG, PNG, and WebP images are allowed.', 422, 'invalid_media_type');
        }
        $size = (int) $disk->size($sourcePath);
        if ($size > self::MAX_BYTES) {
            throw new DomainException('Image must be 5MB or smaller.', 422, 'media_too_large');
        }
        if ($variantId !== null && ! $product->variants()->whereKey($variantId)->exists()) {
            throw new DomainException('Variant does not belong to this product.', 422, 'invalid_variant');
        }

        return DB::transaction(function () use ($product, $disk, $sourcePath, $originalFilename, $mime, $size, $altText, $isPrimary, $variantId, $actor, $ip, $correlationId) {
            $path = 'catalog/products/'.$product->id.'/'.Str::uuid()->toString().'.'.$this->extensionForMime($mime);
            $disk->copy($sourcePath, $path);

            $width = null;
            $height = null;
            if (function_exists('getimagesize')) {
                $info = @getimagesize($disk->path($path));
                if (is_array($info)) {
                    $width = $info[0] ?? null;
                    $height = $info[1] ?? null;
                }
            }

            if ($isPrimary) {
                $product->media()->update(['is_primary' => false]);
            }

            $media = ProductMedia::query()->create([
                'product_id' => $product->id,
                'product_variant_id' => $variantId,
                'path' => $path,
                'original_filename' => $originalFilename,
                'mime' => $mime,
                'size_bytes' => $size,
                'width' => $width,
                'height' => $height,
                'alt_text' => $altText,
                'kind' => 'image',
                'sort_order' => (int) $product->media()->max('sort_order') + 1,
                'is_primary' => $isPrimary || ! $product->media()->where('is_primary', true)->exists(),
            ]);

            $this->audit->record(
                action: 'catalog.media.attached',
                subject: $media,
                before: null,
                after: ['id' => $media->id, 'path' => $media->path, 'product_id' => $product->id, 'source_path' => $sourcePath],
                actor: $actor,
                ipAddress: $ip,
                correlationId: $correlationId,
            );

            app(VisualSearchService::class)->queueIndex($product->id);

            return $media;
        });
    }

    /**
     * @param  list<array{id: int, sort_order?: int, is_primary?: bool, alt_text?: string|null}>  $items
     */
    public function reorder(Product $product, array $items): Product
    {
        return DB::transaction(function () use ($product, $items) {
            $ids = collect($items)->pluck('id')->all();
            $owned = $product->media()->whereIn('id', $ids)->pluck('id')->all();
            if (count($owned) !== count($ids)) {
                throw new DomainException('One or more media items do not belong to this product.', 422, 'invalid_media');
            }

            $primarySet = false;
            foreach ($items as $row) {
                $update = [];
                if (array_key_exists('sort_order', $row)) {
                    $update['sort_order'] = (int) $row['sort_order'];
                }
                if (array_key_exists('alt_text', $row)) {
                    $update['alt_text'] = $row['alt_text'];
                }
                if (($row['is_primary'] ?? false) === true) {
                    $update['is_primary'] = true;
                    $primarySet = true;
                }
                if ($update !== []) {
                    ProductMedia::query()->whereKey($row['id'])->update($update);
                }
            }

            if ($primarySet) {
                $primaryId = collect($items)->firstWhere('is_primary', true)['id'] ?? null;
                if ($primaryId) {
                    $product->media()->where('id', '!=', $primaryId)->update(['is_primary' => false]);
                }
            }

            return $product->fresh(['media']);
        });
    }

    public function delete(ProductMedia $media, ?User $actor = null, ?string $ip = null, ?string $correlationId = null): void
    {
        DB::transaction(function () use ($media, $actor, $ip, $correlationId) {
            $before = ['id' => $media->id, 'path' => $media->path, 'product_id' => $media->product_id];
            Storage::disk('public')->delete($media->path);
            $productId = $media->product_id;
            $wasPrimary = $media->is_primary;
            $media->delete();

            if ($wasPrimary) {
                $next = ProductMedia::query()->where('product_id', $productId)->orderBy('sort_order')->first();
                if ($next) {
                    $next->update(['is_primary' => true]);
                }
            }

            $this->audit->record(
                action: 'catalog.media.deleted',
                subject: $media,
                before: $before,
                after: null,
                actor: $actor,
                ipAddress: $ip,
                correlationId: $correlationId,
            );

            app(VisualSearchService::class)->queueIndex((int) $productId);
        });
    }

    private function validateFile(UploadedFile $file): void
    {
        if (! in_array($file->getMimeType(), self::ALLOWED_MIMES, true)) {
            throw new DomainException(
                'Only JPEG, PNG, and WebP images are allowed.',
                422,
                'invalid_media_type',
            );
        }

        if ($file->getSize() > self::MAX_BYTES) {
            throw new DomainException('Image must be 5MB or smaller.', 422, 'media_too_large');
        }
    }

    private function extensionForMime(string $mime): string
    {
        return match ($mime) {
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp',
            default => throw new DomainException(
                'Only JPEG, PNG, and WebP images are allowed.',
                422,
                'invalid_media_type',
            ),
        };
    }
}
