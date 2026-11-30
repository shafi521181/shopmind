<?php

namespace App\Services\Catalog;

use App\Enums\ProductStatus;
use App\Enums\VariantStatus;
use App\Http\Resources\Catalog\ProductCardResource;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use App\Services\Crm\ConsentService;
use App\Support\StockStatus;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Deterministic catalog recommendations — no live embeddings / paid AI.
 * Personalization signals only when marketing personalization consent is granted.
 */
class CatalogRecommendationService
{
    public function __construct(
        private readonly ConsentService $consents,
    ) {}

    /**
     * @param  array{limit?: int, exclude_ids?: list<int>}  $options
     * @return array{products: list<array<string, mixed>>, strategy: string, personalized: bool, confidence_is_calibrated: bool}
     */
    public function forProduct(Product $seed, ?User $user = null, array $options = []): array
    {
        $limit = min(max((int) ($options['limit'] ?? 8), 1), 24);
        $exclude = array_values(array_unique(array_merge(
            [(int) $seed->id],
            array_map('intval', $options['exclude_ids'] ?? []),
        )));

        $seed->loadMissing(['relations', 'category', 'brand']);

        $ranked = collect();

        // 1) Explicit merchandising relations (highest trust).
        $relatedIds = $seed->relations
            ->pluck('related_product_id')
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values()
            ->all();
        $ranked = $ranked->merge($this->scoreIds($relatedIds, 1000, 'related'));

        // 2) Same category / brand affinity.
        if ($seed->category_id) {
            $catIds = $this->eligibleBaseQuery()
                ->where('category_id', $seed->category_id)
                ->whereNotIn('id', $exclude)
                ->orderByDesc('is_featured')
                ->orderByDesc('published_at')
                ->limit(40)
                ->pluck('id')
                ->map(fn ($id) => (int) $id)
                ->all();
            $ranked = $ranked->merge($this->scoreIds($catIds, 400, 'category'));
        }
        if ($seed->brand_id) {
            $brandIds = $this->eligibleBaseQuery()
                ->where('brand_id', $seed->brand_id)
                ->whereNotIn('id', $exclude)
                ->orderByDesc('published_at')
                ->limit(20)
                ->pluck('id')
                ->map(fn ($id) => (int) $id)
                ->all();
            $ranked = $ranked->merge($this->scoreIds($brandIds, 250, 'brand'));
        }

        // 3) Popularity fallback (units sold on valid orders).
        $ranked = $ranked->merge($this->scoreIds($this->popularProductIds(30), 120, 'popularity'));

        // 4) Featured / newest filler.
        $featured = $this->eligibleBaseQuery()
            ->where('is_featured', true)
            ->whereNotIn('id', $exclude)
            ->orderByDesc('published_at')
            ->limit(20)
            ->pluck('id')
            ->map(fn ($id) => (int) $id)
            ->all();
        $ranked = $ranked->merge($this->scoreIds($featured, 80, 'featured'));

        $personalized = false;
        if ($user && $this->consents->hasGranted($user, 'personalization')) {
            $personalized = true;
            $boostIds = $this->recentPurchaseAffinityIds($user, 20);
            $ranked = $ranked->merge($this->scoreIds($boostIds, 350, 'personalization'));
        }

        return $this->finalize($ranked, $exclude, $limit, $personalized, $seed->category_id ? 'contextual' : 'popularity');
    }

    /**
     * Home / generic surfaces — popularity + featured, optional personalization.
     *
     * @param  array{limit?: int, exclude_ids?: list<int>}  $options
     * @return array{products: list<array<string, mixed>>, strategy: string, personalized: bool, confidence_is_calibrated: bool}
     */
    public function forContext(string $context, ?User $user = null, array $options = []): array
    {
        $limit = min(max((int) ($options['limit'] ?? 8), 1), 24);
        $exclude = array_map('intval', $options['exclude_ids'] ?? []);
        $ranked = collect();

        $ranked = $ranked->merge($this->scoreIds($this->popularProductIds(40), 200, 'popularity'));
        $featured = $this->eligibleBaseQuery()
            ->where('is_featured', true)
            ->orderByDesc('published_at')
            ->limit(30)
            ->pluck('id')
            ->map(fn ($id) => (int) $id)
            ->all();
        $ranked = $ranked->merge($this->scoreIds($featured, 150, 'featured'));

        $personalized = false;
        if ($user && $this->consents->hasGranted($user, 'personalization')) {
            $personalized = true;
            $ranked = $ranked->merge($this->scoreIds($this->recentPurchaseAffinityIds($user, 30), 400, 'personalization'));
        }

        $strategy = $personalized ? 'personalized_fallback' : ($context === 'home' ? 'home_popularity' : 'popularity');

        return $this->finalize($ranked, $exclude, $limit, $personalized, $strategy);
    }

    private function eligibleBaseQuery()
    {
        return Product::query()
            ->published()
            ->where(function ($q): void {
                $q->where('ai_recommendation_eligible', true)
                    ->orWhereNull('ai_recommendation_eligible');
            })
            ->where('status', ProductStatus::Published);
    }

    /**
     * @param  list<int>  $ids
     * @return Collection<int, array{id: int, score: int, reason: string}>
     */
    private function scoreIds(array $ids, int $baseScore, string $reason): Collection
    {
        $out = collect();
        $i = 0;
        foreach ($ids as $id) {
            if ($id <= 0) {
                continue;
            }
            $out->push([
                'id' => $id,
                'score' => $baseScore - $i,
                'reason' => $reason,
            ]);
            $i++;
        }

        return $out;
    }

    /**
     * @return list<int>
     */
    private function popularProductIds(int $limit): array
    {
        if (! Schema::hasTable('order_items') || ! Schema::hasTable('orders')) {
            return [];
        }

        return DB::table('order_items as oi')
            ->join('orders as o', 'o.id', '=', 'oi.order_id')
            ->join('product_variants as pv', 'pv.id', '=', 'oi.product_variant_id')
            ->whereNotIn('o.status', ['cancelled', 'returned'])
            ->whereNotIn('o.payment_status', ['failed', 'refunded'])
            ->groupBy('pv.product_id')
            ->orderByDesc(DB::raw('SUM(oi.quantity)'))
            ->limit($limit)
            ->pluck('pv.product_id')
            ->map(fn ($id) => (int) $id)
            ->all();
    }

    /**
     * @return list<int>
     */
    private function recentPurchaseAffinityIds(User $user, int $limit): array
    {
        $categoryIds = Order::query()
            ->where('user_id', $user->id)
            ->whereNotIn('status', ['cancelled', 'returned'])
            ->latest('placed_at')
            ->limit(10)
            ->with(['items.variant'])
            ->get()
            ->flatMap(fn (Order $o) => $o->items->map(fn ($i) => $i->variant?->product_id))
            ->filter()
            ->unique()
            ->values();

        if ($categoryIds->isEmpty()) {
            return [];
        }

        $productIds = $categoryIds->all();
        $categories = Product::query()->whereIn('id', $productIds)->pluck('category_id')->filter()->unique();

        return $this->eligibleBaseQuery()
            ->whereIn('category_id', $categories)
            ->whereNotIn('id', $productIds)
            ->orderByDesc('published_at')
            ->limit($limit)
            ->pluck('id')
            ->map(fn ($id) => (int) $id)
            ->all();
    }

    /**
     * @param  Collection<int, array{id: int, score: int, reason: string}>  $ranked
     * @param  list<int>  $exclude
     * @return array{products: list<array<string, mixed>>, strategy: string, personalized: bool, confidence_is_calibrated: bool}
     */
    private function finalize(Collection $ranked, array $exclude, int $limit, bool $personalized, string $strategy): array
    {
        $reasonPriority = [
            'related' => 60,
            'personalization' => 50,
            'category' => 40,
            'brand' => 30,
            'popularity' => 20,
            'featured' => 10,
            'catalog' => 0,
        ];
        $scores = [];
        $reasons = [];
        foreach ($ranked as $row) {
            $id = (int) $row['id'];
            if (in_array($id, $exclude, true)) {
                continue;
            }
            $scores[$id] = ($scores[$id] ?? 0) + (int) $row['score'];
            $reason = (string) $row['reason'];
            $prev = $reasons[$id] ?? 'catalog';
            if (($reasonPriority[$reason] ?? 0) >= ($reasonPriority[$prev] ?? 0)) {
                $reasons[$id] = $reason;
            }
        }
        arsort($scores);
        $orderedIds = array_keys($scores);

        $products = $this->eligibleBaseQuery()
            ->with(['brand', 'category', 'media', 'variants.inventoryBalances'])
            ->whereIn('id', $orderedIds)
            ->get()
            ->keyBy('id');

        $cards = [];
        foreach ($orderedIds as $id) {
            /** @var Product|null $product */
            $product = $products->get($id);
            if (! $product || ! $product->isPubliclyVisible()) {
                continue;
            }
            if (! $this->hasPurchasableVariant($product)) {
                continue;
            }
            $card = (new ProductCardResource($product))->resolve();
            $card['recommendation_reason'] = $reasons[$id] ?? 'catalog';
            $cards[] = $card;
            if (count($cards) >= $limit) {
                break;
            }
        }

        return [
            'products' => $cards,
            'strategy' => $strategy,
            'personalized' => $personalized,
            'confidence_is_calibrated' => false,
            'note' => 'Deterministic catalog ranking. Not a learned recommender; scores are not calibrated probabilities.',
        ];
    }

    private function hasPurchasableVariant(Product $product): bool
    {
        $variants = $product->relationLoaded('variants')
            ? $product->variants
            : $product->variants()->get();

        if ($variants->isEmpty()) {
            return false;
        }

        $active = $variants->filter(function ($v) {
            $status = $v->status instanceof VariantStatus ? $v->status : VariantStatus::tryFrom((string) $v->status);

            return $status === null || $status === VariantStatus::Active;
        });
        if ($active->isEmpty()) {
            return false;
        }

        // When inventory balances are present, exclude true out-of-stock products.
        // Missing balances = untracked stock — do not invent unavailability.
        $tracked = $active->filter(fn ($v) => $v->relationLoaded('inventoryBalances') && $v->inventoryBalances->isNotEmpty());
        if ($tracked->isEmpty()) {
            return true;
        }

        return $tracked->sum(fn ($v) => StockStatus::variantAvailable($v)) > 0;
    }
}
