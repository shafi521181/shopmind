<?php

namespace App\Services\Cms;

use App\Exceptions\DomainException;
use App\Models\CmsArticle;
use App\Models\CmsPage;
use App\Models\SeoRedirect;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Storage;

class SeoService
{
    public function listRedirects(array $filters = []): LengthAwarePaginator
    {
        $query = SeoRedirect::query()->latest('id');
        if (! empty($filters['q'])) {
            $q = (string) $filters['q'];
            $query->where(function ($b) use ($q): void {
                $b->where('from_path', 'like', "%{$q}%")
                    ->orWhere('to_path', 'like', "%{$q}%")
                    ->orWhere('note', 'like', "%{$q}%");
            });
        }
        $perPage = min(max((int) ($filters['per_page'] ?? 25), 1), 100);

        return $query->paginate($perPage);
    }

    /**
     * @param  array{from_path: string, to_path: string, status_code?: int, note?: string, is_active?: bool}  $data
     */
    public function createRedirect(array $data, ?User $actor = null): SeoRedirect
    {
        $from = $this->normalizeInternalPath((string) $data['from_path']);
        $to = $this->normalizeInternalPath((string) $data['to_path']);
        $this->assertSafeRedirect($from, $to);

        return SeoRedirect::query()->updateOrCreate(
            ['from_path' => $from],
            [
                'to_path' => $to,
                'status_code' => (int) ($data['status_code'] ?? 301),
                'is_active' => array_key_exists('is_active', $data) ? (bool) $data['is_active'] : true,
                'note' => $data['note'] ?? null,
                'created_by' => $actor?->id,
            ],
        );
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function updateRedirect(SeoRedirect $redirect, array $data): SeoRedirect
    {
        $from = isset($data['from_path']) ? $this->normalizeInternalPath((string) $data['from_path']) : $redirect->from_path;
        $to = isset($data['to_path']) ? $this->normalizeInternalPath((string) $data['to_path']) : $redirect->to_path;
        $this->assertSafeRedirect($from, $to, $redirect->id);

        $redirect->fill([
            'from_path' => $from,
            'to_path' => $to,
            'status_code' => (int) ($data['status_code'] ?? $redirect->status_code),
            'is_active' => array_key_exists('is_active', $data) ? (bool) $data['is_active'] : $redirect->is_active,
            'note' => array_key_exists('note', $data) ? $data['note'] : $redirect->note,
        ])->save();

        return $redirect->fresh();
    }

    /**
     * Real SEO audit across CMS pages, articles, products, categories, and brands.
     *
     * @return array<string, mixed>
     */
    public function metadataAudit(): array
    {
        $rows = [];
        $push = function (string $entity, int $id, string $name, string $slug, ?string $title, ?string $desc, ?string $canonical, ?string $og, bool $noindex = false) use (&$rows): void {
            $warnings = [];
            if (! $title) {
                $warnings[] = 'missing_meta_title';
            } elseif (mb_strlen($title) > 60) {
                $warnings[] = 'meta_title_over_60';
            }
            if (! $desc) {
                $warnings[] = 'missing_meta_description';
            } elseif (mb_strlen($desc) > 160) {
                $warnings[] = 'meta_description_over_160';
            }
            if (! $og) {
                $warnings[] = 'missing_og_image';
            }
            $rows[] = [
                'entity' => $entity,
                'id' => $id,
                'name' => $name,
                'slug' => $slug,
                'seo_title' => $title,
                'seo_description' => $desc,
                'canonical_url' => $canonical,
                'og_image_path' => $og,
                'noindex' => $noindex,
                'warnings' => $warnings,
            ];
        };

        foreach (CmsPage::query()->limit(100)->get() as $p) {
            $push('cms_page', $p->id, $p->title, '/'.$p->slug, $p->seo_title, $p->seo_description, $p->canonical_url, $p->og_image_path, (bool) $p->noindex);
        }
        foreach (CmsArticle::query()->limit(100)->get() as $a) {
            $push('cms_article', $a->id, $a->title, '/journal/'.$a->slug, $a->seo_title, $a->seo_description, $a->canonical_url, $a->og_image_path ?? $a->hero_image_path, (bool) $a->noindex);
        }
        foreach (\App\Models\Product::query()->limit(100)->get() as $pr) {
            $push('product', $pr->id, $pr->name, '/products/'.$pr->slug, $pr->seo_title, $pr->seo_description, $pr->canonical_url, $pr->og_image_path, ! (bool) ($pr->search_visibility ?? true));
        }
        foreach (\App\Models\Category::query()->limit(100)->get() as $c) {
            $push('category', $c->id, $c->name, '/categories/'.$c->slug, $c->seo_title, $c->seo_description, null, $c->image_path, false);
        }
        foreach (\App\Models\Brand::query()->limit(100)->get() as $b) {
            $push('brand', $b->id, $b->name, '/brands/'.$b->slug, $b->seo_title, $b->seo_description, null, $b->logo_path, false);
        }

        $withWarnings = collect($rows)->filter(fn ($r) => $r['warnings'] !== [])->count();

        return [
            'summary' => [
                'total_audited' => count($rows),
                'with_warnings' => $withWarnings,
                'active_redirects' => SeoRedirect::query()->where('is_active', true)->count(),
            ],
            'items' => $rows,
        ];
    }

    private function normalizeInternalPath(string $raw): string
    {
        $trimmed = trim($raw);
        if (str_contains($trimmed, '://') || str_starts_with($trimmed, '//') || preg_match('/^(javascript|data|vbscript):/i', $trimmed)) {
            throw new DomainException('Only internal storefront paths (starting with /) are allowed for redirects.', 422, 'unsafe_external_redirect');
        }

        return '/'.ltrim($trimmed, '/');
    }

    private function assertSafeRedirect(string $from, string $to, ?int $ignoreId = null): void
    {
        if ($from === $to) {
            throw new DomainException('Redirect from and to must differ.', 422, 'invalid_redirect');
        }

        $cursor = $to;
        $visited = [$from => true];
        for ($hop = 0; $hop < 10; $hop++) {
            if (isset($visited[$cursor])) {
                throw new DomainException('Redirect loop detected.', 422, 'redirect_loop');
            }
            $visited[$cursor] = true;
            $next = SeoRedirect::query()
                ->where('from_path', $cursor)
                ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
                ->value('to_path');
            if (! $next) {
                break;
            }
            $cursor = $next;
        }
    }

    public function resolve(string $path): ?SeoRedirect
    {
        $normalized = '/'.ltrim($path, '/');

        return SeoRedirect::query()
            ->where('from_path', $normalized)
            ->where('is_active', true)
            ->first();
    }

    /**
     * @return array<string, mixed>
     */
    public function metadataForPage(CmsPage $page): array
    {
        $ogUrl = $this->resolvePublicMediaUrl($page->og_image_path);
        $canonical = $page->canonical_url ?: null;

        return [
            'title' => $page->seo_title ?: $page->title,
            'description' => $page->seo_description,
            'keywords' => $page->seo_keywords,
            'canonical' => $canonical,
            'canonical_url' => $canonical,
            'og_image_path' => $page->og_image_path,
            'og_image_url' => $ogUrl,
            'open_graph' => $ogUrl ? ['images' => [$ogUrl]] : null,
            'noindex' => (bool) $page->noindex,
            'locale' => $page->locale,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function metadataForArticle(CmsArticle $article): array
    {
        $ogPath = $article->og_image_path ?: $article->hero_image_path;
        $ogUrl = $this->resolvePublicMediaUrl($ogPath);
        $canonical = $article->canonical_url ?: null;

        return [
            'title' => $article->seo_title ?: $article->title,
            'description' => $article->seo_description ?: $article->excerpt,
            'keywords' => $article->seo_keywords,
            'canonical' => $canonical,
            'canonical_url' => $canonical,
            'og_image_path' => $ogPath,
            'og_image_url' => $ogUrl,
            'open_graph' => $ogUrl ? ['images' => [$ogUrl]] : null,
            'noindex' => (bool) $article->noindex,
            'locale' => $article->locale,
            'type' => $article->type,
        ];
    }

    private function resolvePublicMediaUrl(?string $path): ?string
    {
        if (! $path) {
            return null;
        }
        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://') || str_starts_with($path, '/')) {
            return $path;
        }

        return Storage::disk((string) config('shopmind.cms.media_disk', 'public'))->url($path);
    }
}
