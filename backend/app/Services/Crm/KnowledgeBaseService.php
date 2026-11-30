<?php

namespace App\Services\Crm;

use App\Exceptions\DomainException;
use App\Models\KbArticle;
use App\Models\KbCategory;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

class KnowledgeBaseService
{
    /**
     * @param  array{name: string, slug?: string, sort_order?: int}  $data
     */
    public function createCategory(array $data): KbCategory
    {
        return KbCategory::query()->create([
            'name' => $data['name'],
            'slug' => $data['slug'] ?? Str::slug($data['name']),
            'sort_order' => $data['sort_order'] ?? 0,
            'is_published' => true,
        ]);
    }

    /**
     * @param  array{title: string, body: string, slug?: string, excerpt?: string, kb_category_id?: int, tags?: array, status?: string}  $data
     */
    public function createArticle(array $data, ?User $author = null): KbArticle
    {
        $status = $data['status'] ?? 'draft';

        return KbArticle::query()->create([
            'kb_category_id' => $data['kb_category_id'] ?? null,
            'title' => $data['title'],
            'slug' => $data['slug'] ?? Str::slug($data['title']),
            'status' => $status,
            'excerpt' => $data['excerpt'] ?? null,
            'body' => $data['body'],
            'tags' => $data['tags'] ?? null,
            'authored_by' => $author?->id,
            'published_at' => $status === 'published' ? now() : null,
        ]);
    }

    public function publish(KbArticle $article, User $actor): KbArticle
    {
        $article->status = 'published';
        $article->published_at = now();
        $article->authored_by = $article->authored_by ?? $actor->id;
        $article->save();

        return $article->fresh();
    }

    /**
     * Simple keyword search for sandbox AI / public help.
     *
     * @return Collection<int, KbArticle>
     */
    public function search(string $query, int $limit = 10): Collection
    {
        $terms = collect(preg_split('/\s+/', Str::lower(trim($query)) ?: '') ?: [])
            ->filter(fn ($t) => strlen($t) > 2)
            ->take(5);

        $builder = KbArticle::query()->where('status', 'published');

        if ($terms->isEmpty()) {
            return $builder->latest('published_at')->limit($limit)->get();
        }

        $builder->where(function ($q) use ($terms) {
            foreach ($terms as $term) {
                $q->orWhere('title', 'like', '%'.$term.'%')
                    ->orWhere('body', 'like', '%'.$term.'%')
                    ->orWhere('excerpt', 'like', '%'.$term.'%');
            }
        });

        return $builder->limit($limit)->get();
    }

    public function publicShow(string $slug): KbArticle
    {
        $article = KbArticle::query()->where('slug', $slug)->where('status', 'published')->first();
        if (! $article) {
            throw new DomainException('Article not found.', 404, 'kb_not_found');
        }

        return $article;
    }
}
