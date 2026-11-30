<?php

namespace App\Services\Cms;

use App\Models\CmsPage;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Optional on-demand storefront cache invalidation after CMS publish.
 * Secret stays server-side (CMS_REVALIDATE_SECRET) — never exposed publicly.
 */
class CmsStorefrontRevalidationService
{
    public function invalidatePage(CmsPage $page): void
    {
        $paths = $this->pathsForSlug((string) $page->slug);
        $this->invalidatePaths($paths, ['cms', 'cms-page-'.$page->slug], $page->slug, $page->locale);
    }

    /**
     * @param  list<string>  $paths
     * @param  list<string>  $tags
     */
    public function invalidatePaths(array $paths, array $tags = ['cms'], ?string $slug = null, ?string $locale = null): void
    {
        $url = config('shopmind.cms.storefront_revalidate_url');
        $secret = config('shopmind.cms.storefront_revalidate_secret');
        if (! is_string($url) || $url === '' || ! is_string($secret) || $secret === '') {
            return;
        }

        try {
            Http::timeout(5)
                ->withHeaders(['x-cms-revalidate-secret' => $secret])
                ->post($url, [
                    'slug' => $slug,
                    'locale' => $locale,
                    'paths' => $paths,
                    'tags' => $tags,
                ]);
        } catch (\Throwable $e) {
            Log::warning('cms.storefront_revalidate_failed', [
                'slug' => $slug,
                'message' => $e->getMessage(),
            ]);
        }
    }

    /**
     * @return list<string>
     */
    private function pathsForSlug(string $slug): array
    {
        if ($slug === 'home' || $slug === '') {
            return ['/'];
        }

        return ['/'.$slug, '/'];
    }
}
