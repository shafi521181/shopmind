<?php

namespace App\Services\Cms;

use App\Exceptions\DomainException;
use App\Models\CmsPage;
use App\Models\CmsPreviewToken;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Support\Str;

class CmsPreviewService
{
    public function __construct(
        private readonly CmsPageService $pages,
        private readonly CmsRevisionService $revisions,
        private readonly AuditLogger $audit,
    ) {}

    /**
     * @return array{token: string, expires_at: string, preview: CmsPreviewToken}
     */
    public function issueToken(
        CmsPage $page,
        User $actor,
        string $locale = 'en',
        string $device = 'desktop',
        ?int $revisionVersion = null,
        ?int $ttlMinutes = null,
    ): array {
        $ttl = $ttlMinutes ?? (int) config('shopmind.cms.preview_ttl_minutes', 30);
        $plain = Str::random(48);
        $token = CmsPreviewToken::query()->create([
            'token_hash' => hash('sha256', $plain),
            'cms_page_id' => $page->id,
            'revision_version' => $revisionVersion,
            'locale' => $locale,
            'device' => in_array($device, ['mobile', 'desktop'], true) ? $device : 'desktop',
            'expires_at' => now()->addMinutes($ttl),
            'created_by' => $actor->id,
            'meta' => ['noindex' => true],
        ]);

        $this->audit->record('cms.preview.issued', $page, null, [
            'token_id' => $token->id,
            'expires_at' => $token->expires_at?->toIso8601String(),
        ], $actor);

        return [
            'token' => $plain,
            'expires_at' => $token->expires_at?->toIso8601String() ?? '',
            'preview' => $token,
        ];
    }

    public function resolve(string $plainToken): CmsPreviewToken
    {
        $hash = hash('sha256', $plainToken);
        $token = CmsPreviewToken::query()->where('token_hash', $hash)->first();
        if (! $token || ! $token->isValid()) {
            throw new DomainException('Preview token is invalid or expired.', 403, 'cms_preview_invalid');
        }

        return $token;
    }

    /**
     * @return array<string, mixed>
     */
    public function previewPayload(string $plainToken): array
    {
        $token = $this->resolve($plainToken);
        $page = $token->page()->with('sections')->first();
        if (! $page) {
            throw new DomainException('Preview page missing.', 404, 'cms_page_not_found');
        }

        $snapshot = null;
        if ($token->revision_version) {
            $rev = $this->revisions->find('page', $page->id, (int) $token->revision_version);
            if (! $rev) {
                throw new DomainException('Preview revision not found.', 404, 'revision_not_found');
            }
            $snapshot = $rev->snapshot;
        }

        $sections = $snapshot['sections'] ?? $page->sections
            ->sortBy('sort_order')
            ->values()
            ->all();

        if ($token->device === 'mobile' || $token->device === 'desktop') {
            $device = $token->device;
            if (is_array($sections) && isset($sections[0]) && is_array($sections[0])) {
                $sections = array_values(array_filter($sections, function ($s) use ($device) {
                    $vis = $s['visibility'] ?? null;
                    if ($vis === null) {
                        return true;
                    }

                    return (bool) ($vis[$device] ?? true);
                }));
            } else {
                $sections = collect($sections)->filter(function ($s) use ($device) {
                    $vis = is_object($s) ? ($s->visibility ?? null) : null;
                    if ($vis === null) {
                        return true;
                    }

                    return (bool) ($vis[$device] ?? true);
                })->values()->all();
            }
        }

        return [
            'is_preview' => true,
            'noindex' => true,
            'locale' => $token->locale,
            'device' => $token->device,
            'expires_at' => $token->expires_at?->toIso8601String(),
            'page' => $snapshot ? array_merge($snapshot, ['id' => $page->id]) : $this->pages->pageSnapshot($page),
            'sections' => $sections,
            'seo' => [
                'title' => ($snapshot['seo_title'] ?? $page->seo_title) ?: ($snapshot['title'] ?? $page->title),
                'description' => $snapshot['seo_description'] ?? $page->seo_description,
                'keywords' => $snapshot['seo_keywords'] ?? $page->seo_keywords,
                'canonical' => $snapshot['canonical_url'] ?? $page->canonical_url,
                'canonical_url' => $snapshot['canonical_url'] ?? $page->canonical_url,
                'og_image_path' => $snapshot['og_image_path'] ?? $page->og_image_path,
                'noindex' => true,
                'robots' => 'noindex,nofollow',
            ],
        ];
    }

    public function revoke(CmsPreviewToken $token, User $actor): void
    {
        $token->revoked_at = now();
        $token->save();
        $this->audit->record('cms.preview.revoked', $token->page ?? $token, null, ['token_id' => $token->id], $actor);
    }
}
