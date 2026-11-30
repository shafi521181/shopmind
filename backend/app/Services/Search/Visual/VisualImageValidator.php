<?php

namespace App\Services\Search\Visual;

use App\Exceptions\DomainException;
use App\Services\Catalog\MediaService;
use Illuminate\Http\UploadedFile;

class VisualImageValidator
{
    /**
     * @return array{path: string, mime: string, width: int, height: int, size: int}
     */
    public function validateUpload(UploadedFile $file): array
    {
        $mime = (string) ($file->getMimeType() ?: '');
        if (! in_array($mime, MediaService::ALLOWED_MIMES, true)) {
            throw new DomainException('Only JPEG, PNG, and WebP images are allowed.', 422, 'invalid_media_type');
        }

        $maxBytes = (int) config('shopmind.ai.visual_search.max_upload_bytes', MediaService::MAX_BYTES);
        if ((int) $file->getSize() > $maxBytes) {
            throw new DomainException('Image must be 5MB or smaller.', 422, 'media_too_large');
        }

        $path = $file->getRealPath();
        if (! $path || ! is_file($path)) {
            throw new DomainException('Uploaded image is not readable.', 422, 'invalid_image');
        }

        $info = @getimagesize($path);
        if (! is_array($info) || ($info[0] ?? 0) < 1 || ($info[1] ?? 0) < 1) {
            throw new DomainException('Unsupported or malformed image.', 422, 'invalid_image');
        }

        $width = (int) $info[0];
        $height = (int) $info[1];
        $min = (int) config('shopmind.ai.visual_search.min_dimension', 32);
        $max = (int) config('shopmind.ai.visual_search.max_dimension', 4096);
        if ($width < $min || $height < $min) {
            throw new DomainException("Image must be at least {$min}×{$min} pixels.", 422, 'image_too_small');
        }
        if ($width > $max || $height > $max) {
            throw new DomainException("Image dimensions must be {$max}×{$max} or smaller.", 422, 'image_too_large');
        }

        // Bound decode cost: reject huge decoded rasters even if file size is small.
        if (($width * $height) > (int) config('shopmind.ai.visual_search.max_pixels', 16_777_216)) {
            throw new DomainException('Image resolution exceeds safe processing limits.', 422, 'image_too_large');
        }

        return [
            'path' => $path,
            'mime' => $mime,
            'width' => $width,
            'height' => $height,
            'size' => (int) $file->getSize(),
        ];
    }
}
