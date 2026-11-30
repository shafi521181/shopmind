<?php

namespace App\Services\Cms;

use App\Enums\CmsWorkflowStatus;
use App\Exceptions\DomainException;
use App\Models\CmsMediaAsset;
use App\Models\CmsMediaUsage;
use App\Models\CmsPage;
use App\Models\CmsSection;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class CmsMediaLibraryService
{
    public const ALLOWED_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

    public function __construct(
        private readonly AuditLogger $audit,
    ) {}

    /**
     * @param  array<string, mixed>  $filters
     */
    public function list(array $filters = []): LengthAwarePaginator
    {
        $query = CmsMediaAsset::query()->withCount('usages')->with('usages')->latest('id');
        if (! empty($filters['q'])) {
            $q = (string) $filters['q'];
            $query->where(function ($b) use ($q) {
                $b->where('filename', 'like', "%{$q}%")
                    ->orWhere('alt_text', 'like', "%{$q}%")
                    ->orWhere('path', 'like', "%{$q}%");
            });
        }
        if (! empty($filters['mime'])) {
            $query->where('mime', $filters['mime']);
        }
        if (($filters['in_use'] ?? null) === 'used') {
            $query->has('usages');
        } elseif (($filters['in_use'] ?? null) === 'unused') {
            $query->doesntHave('usages');
        }

        $perPage = min(max((int) ($filters['per_page'] ?? 24), 1), 100);
        $page = max((int) ($filters['page'] ?? 1), 1);

        return $query->paginate($perPage, ['*'], 'page', $page);
    }

    public function upload(UploadedFile $file, User $actor, ?string $altText = null): CmsMediaAsset
    {
        $this->validateFile($file);
        $disk = (string) config('shopmind.cms.media_disk', 'public');
        $dir = 'cms/media/'.now()->format('Y/m');
        $ext = $this->extensionForMime((string) $file->getMimeType());
        $filename = Str::uuid()->toString().'.'.$ext;
        $path = $file->storeAs($dir, $filename, $disk);

        $size = [$file->getSize()];
        $width = null;
        $height = null;
        if (function_exists('getimagesize') && $file->getRealPath()) {
            $info = @getimagesize($file->getRealPath());
            if (is_array($info)) {
                $width = $info[0] ?? null;
                $height = $info[1] ?? null;
            }
        }

        $asset = CmsMediaAsset::query()->create([
            'disk' => $disk,
            'path' => $path,
            'filename' => $file->getClientOriginalName() ?: $filename,
            'mime' => $file->getMimeType(),
            'size_bytes' => (int) ($size[0] ?? 0),
            'width' => $width,
            'height' => $height,
            'alt_text' => $altText,
            'uploaded_by' => $actor->id,
        ]);

        $this->audit->record('cms.media.uploaded', $asset, null, ['path' => $path], $actor);

        return $asset;
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function updateMeta(CmsMediaAsset $asset, array $data, User $actor): CmsMediaAsset
    {
        $before = $asset->only(['alt_text', 'focal_point', 'meta']);
        if (array_key_exists('alt_text', $data)) {
            $asset->alt_text = $data['alt_text'];
        }
        if (array_key_exists('focal_point', $data)) {
            $asset->focal_point = $data['focal_point'];
        }
        if (array_key_exists('meta', $data)) {
            $asset->meta = $data['meta'];
        }
        $asset->save();
        $this->audit->record('cms.media.updated', $asset, $before, $asset->only(['alt_text', 'focal_point', 'meta']), $actor);

        return $asset->fresh();
    }

    public function attachUsage(
        CmsMediaAsset $asset,
        string $usableType,
        int $usableId,
        string $fieldKey,
        ?User $actor = null,
    ): CmsMediaUsage {
        $usage = CmsMediaUsage::query()->updateOrCreate(
            [
                'cms_media_asset_id' => $asset->id,
                'usable_type' => $usableType,
                'usable_id' => $usableId,
                'field_key' => $fieldKey,
            ],
            []
        );

        if ($actor) {
            $this->audit->record('cms.media.usage_attached', $asset, null, [
                'usable_type' => $usableType,
                'usable_id' => $usableId,
                'field_key' => $fieldKey,
            ], $actor);
        }

        return $usage;
    }

    public function detachUsage(CmsMediaUsage $usage, ?User $actor = null): void
    {
        $asset = $usage->asset;
        $usage->delete();
        if ($actor && $asset) {
            $this->audit->record('cms.media.usage_detached', $asset, null, ['usage_id' => $usage->id], $actor);
        }
    }

    public function delete(CmsMediaAsset $asset, User $actor, bool $force = false): void
    {
        $publishedRefs = $this->publishedUsageCount($asset);
        if ($publishedRefs > 0 && ! $force) {
            throw new DomainException(
                "Media is referenced by {$publishedRefs} published CMS usage(s).",
                422,
                'cms_media_in_use'
            );
        }

        DB::transaction(function () use ($asset, $actor, $force) {
            if ($force) {
                CmsMediaUsage::query()->where('cms_media_asset_id', $asset->id)->delete();
            }
            $asset->delete();
            $this->audit->record('cms.media.deleted', $asset, null, ['force' => $force], $actor);
        });
    }

    private function publishedUsageCount(CmsMediaAsset $asset): int
    {
        $usages = CmsMediaUsage::query()->where('cms_media_asset_id', $asset->id)->get();
        $count = 0;
        foreach ($usages as $usage) {
            if (in_array($usage->usable_type, ['page', CmsPage::class], true)) {
                $page = CmsPage::query()->find($usage->usable_id);
                if ($page && $page->status === 'published' && $page->workflow_status === CmsWorkflowStatus::Published->value) {
                    $count++;
                }
            }
            if (in_array($usage->usable_type, ['section', CmsSection::class], true)) {
                $section = CmsSection::query()->with('page')->find($usage->usable_id);
                $page = $section?->page;
                if ($page && $page->status === 'published' && $page->workflow_status === CmsWorkflowStatus::Published->value) {
                    $count++;
                }
            }
            if (in_array($usage->usable_type, ['article', \App\Models\CmsArticle::class], true)) {
                $article = \App\Models\CmsArticle::query()->find($usage->usable_id);
                if ($article && $article->status === 'published') {
                    $count++;
                }
            }
            if (in_array($usage->usable_type, ['global_section', \App\Models\CmsGlobalSection::class], true)) {
                $global = \App\Models\CmsGlobalSection::query()->find($usage->usable_id);
                if ($global && $global->status === 'published') {
                    $count++;
                }
            }
        }

        return $count;
    }

    private function validateFile(UploadedFile $file): void
    {
        $max = (int) config('shopmind.cms.media_max_bytes', 8_388_608);
        if ($file->getSize() > $max) {
            throw new DomainException('File exceeds maximum allowed size.', 422, 'cms_media_too_large');
        }
        $mime = (string) $file->getMimeType();
        if (! in_array($mime, self::ALLOWED_MIMES, true)) {
            throw new DomainException('Unsupported media type.', 422, 'cms_media_mime');
        }
    }

    private function extensionForMime(string $mime): string
    {
        return match ($mime) {
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp',
            'image/gif' => 'gif',
            default => 'bin',
        };
    }
}
