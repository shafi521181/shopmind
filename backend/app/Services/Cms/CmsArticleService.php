<?php

namespace App\Services\Cms;

use App\Exceptions\DomainException;
use App\Models\CmsArticle;
use App\Models\User;
use Illuminate\Support\Str;

class CmsArticleService
{
    public function __construct(
        private readonly CmsRevisionService $revisions,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data, ?User $author = null): CmsArticle
    {
        $locale = $data['locale'] ?? config('shopmind.cms.default_locale', 'en');
        $article = CmsArticle::query()->create([
            'title' => $data['title'],
            'slug' => $data['slug'] ?? Str::slug($data['title']),
            'locale' => $locale,
            'translation_group' => $data['translation_group'] ?? (string) Str::uuid(),
            'type' => $data['type'] ?? 'blog',
            'status' => 'draft',
            'workflow_status' => 'draft',
            'excerpt' => $data['excerpt'] ?? null,
            'body' => CmsContentSanitizer::sanitizeHtml($data['body'] ?? null),
            'hero_image_path' => $data['hero_image_path'] ?? null,
            'media_refs' => $data['media_refs'] ?? null,
            'seo_title' => $data['seo_title'] ?? null,
            'seo_description' => $data['seo_description'] ?? null,
            'seo_keywords' => $data['seo_keywords'] ?? null,
            'canonical_url' => CmsContentSanitizer::sanitizeUrl($data['canonical_url'] ?? null),
            'og_image_path' => $data['og_image_path'] ?? null,
            'noindex' => (bool) ($data['noindex'] ?? false),
            'authored_by' => $author?->id,
        ]);

        $this->revisions->snapshot('article', $article->id, $article->toArray(), $author);

        return $article;
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(CmsArticle $article, array $data, ?User $actor = null): CmsArticle
    {
        if (array_key_exists('body', $data)) {
            $data['body'] = CmsContentSanitizer::sanitizeHtml($data['body']);
        }
        if (array_key_exists('canonical_url', $data)) {
            $data['canonical_url'] = CmsContentSanitizer::sanitizeUrl($data['canonical_url']);
        }
        $article->fill(collect($data)->only([
            'title', 'slug', 'locale', 'type', 'excerpt', 'body', 'hero_image_path', 'media_refs',
            'seo_title', 'seo_description', 'seo_keywords', 'canonical_url', 'og_image_path', 'noindex',
        ])->all());
        if ($article->workflow_status === 'published') {
            $article->workflow_status = 'draft';
            $article->status = 'draft';
        }
        $article->save();
        $this->revisions->snapshot('article', $article->id, $article->toArray(), $actor);

        return $article;
    }

    public function submitForReview(CmsArticle $article): CmsArticle
    {
        $article->workflow_status = 'in_review';
        $article->save();

        return $article;
    }

    public function approve(CmsArticle $article, User $reviewer): CmsArticle
    {
        if ($article->workflow_status !== 'in_review') {
            throw new DomainException('Article is not in review.', 422, 'invalid_cms_state');
        }
        $article->workflow_status = 'approved';
        $article->reviewed_by = $reviewer->id;
        $article->reviewed_at = now();
        $article->save();

        return $article;
    }

    public function publish(CmsArticle $article, User $actor): CmsArticle
    {
        if (config('shopmind.cms.require_approval_to_publish') && ! in_array($article->workflow_status, ['approved', 'published'], true)) {
            throw new DomainException('Article must be approved before publish.', 422, 'cms_not_approved');
        }
        $article->status = 'published';
        $article->workflow_status = 'published';
        $article->published_at = now();
        $article->published_by = $actor->id;
        $article->save();
        $this->revisions->snapshot('article', $article->id, $article->toArray(), $actor);

        return $article;
    }

    public function publicList(string $locale = 'en', ?string $type = null)
    {
        $q = CmsArticle::query()
            ->where('locale', $locale)
            ->where('status', 'published')
            ->where('workflow_status', 'published')
            ->whereNotNull('published_at')
            ->where('published_at', '<=', now())
            ->orderByDesc('published_at')
            ->orderByDesc('id');

        if ($type) {
            $q->where('type', $type);
        }

        return $q->paginate(20);
    }

    public function publicBySlug(string $slug, string $locale = 'en'): CmsArticle
    {
        $article = CmsArticle::query()->where('slug', $slug)->where('locale', $locale)->first();
        if (! $article || ! $article->isPubliclyVisible()) {
            throw new DomainException('Article not found.', 404, 'cms_article_not_found');
        }

        return $article;
    }
}
