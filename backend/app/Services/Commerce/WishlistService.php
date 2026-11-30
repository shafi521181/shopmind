<?php

namespace App\Services\Commerce;

use App\Enums\VariantStatus;
use App\Exceptions\DomainException;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use App\Models\Wishlist;
use App\Models\WishlistItem;
use App\Support\Money;
use App\Support\StockStatus;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class WishlistService
{
    public function forUser(User $user): Wishlist
    {
        return Wishlist::query()->firstOrCreate(
            ['user_id' => $user->id],
            ['name' => 'Default'],
        );
    }

    /**
     * @return Collection<int, array<string, mixed>>
     */
    public function listItems(User $user): Collection
    {
        $wishlist = $this->forUser($user);

        $items = WishlistItem::query()
            ->where('wishlist_id', $wishlist->id)
            ->with([
                'product' => fn ($q) => $q->with([
                    'brand:id,name,slug',
                    'media',
                    'variants.inventoryBalances',
                ]),
                'variant.inventoryBalances',
            ])
            ->orderByDesc('id')
            ->get();

        return $items->map(fn (WishlistItem $item) => $this->presentItem($item));
    }

    /**
     * @return array{active: bool, item: array<string, mixed>|null, items: Collection<int, array<string, mixed>>}
     */
    public function add(User $user, int $productId, ?int $variantId = null): array
    {
        $product = Product::query()->published()->whereKey($productId)->first();
        if (! $product) {
            throw new DomainException('Product is not available.', 422, 'product_unavailable');
        }

        if ($variantId !== null) {
            $variant = ProductVariant::query()
                ->whereKey($variantId)
                ->where('product_id', $product->id)
                ->where('status', VariantStatus::Active)
                ->first();
            if (! $variant) {
                throw new DomainException('Variant is not available for this product.', 422, 'variant_unavailable');
            }
        }

        $wishlist = $this->forUser($user);

        $existing = WishlistItem::query()
            ->where('wishlist_id', $wishlist->id)
            ->where('product_id', $productId)
            ->when(
                $variantId === null,
                fn ($q) => $q->whereNull('product_variant_id'),
                fn ($q) => $q->where('product_variant_id', $variantId),
            )
            ->first();

        if ($existing) {
            return [
                'active' => true,
                'item' => $this->presentItem($existing->loadMissing([
                    'product.brand',
                    'product.media',
                    'product.variants.inventoryBalances',
                    'variant.inventoryBalances',
                ])),
                'items' => $this->listItems($user),
            ];
        }

        // Prefer one row per product when UI toggles by product id.
        if ($variantId === null) {
            WishlistItem::query()
                ->where('wishlist_id', $wishlist->id)
                ->where('product_id', $productId)
                ->delete();
        }

        $item = WishlistItem::query()->create([
            'wishlist_id' => $wishlist->id,
            'product_id' => $productId,
            'product_variant_id' => $variantId,
        ]);

        return [
            'active' => true,
            'item' => $this->presentItem($item->load([
                'product.brand',
                'product.media',
                'product.variants.inventoryBalances',
                'variant.inventoryBalances',
            ])),
            'items' => $this->listItems($user),
        ];
    }

    /**
     * @return Collection<int, array<string, mixed>>
     */
    public function removeByProduct(User $user, int $productId): Collection
    {
        $wishlist = $this->forUser($user);
        WishlistItem::query()
            ->where('wishlist_id', $wishlist->id)
            ->where('product_id', $productId)
            ->delete();

        return $this->listItems($user);
    }

    /**
     * @return Collection<int, array<string, mixed>>
     */
    public function removeItem(User $user, WishlistItem $item): Collection
    {
        $wishlist = $this->forUser($user);
        if ((int) $item->wishlist_id !== (int) $wishlist->id) {
            throw new DomainException('Wishlist item not found.', 404, 'wishlist_item_not_found');
        }
        $item->delete();

        return $this->listItems($user);
    }

    public function contains(User $user, int $productId): bool
    {
        $wishlist = Wishlist::query()->where('user_id', $user->id)->first();
        if (! $wishlist) {
            return false;
        }

        return WishlistItem::query()
            ->where('wishlist_id', $wishlist->id)
            ->where('product_id', $productId)
            ->exists();
    }

    /**
     * Merge guest local items into the authenticated wishlist (dedupe by product_id).
     *
     * @param  list<array{product_id: int, product_variant_id?: int|null}>  $items
     * @return Collection<int, array<string, mixed>>
     */
    public function syncFromGuest(User $user, array $items): Collection
    {
        return DB::transaction(function () use ($user, $items) {
            foreach ($items as $row) {
                $productId = (int) ($row['product_id'] ?? 0);
                if ($productId < 1) {
                    continue;
                }
                $variantId = isset($row['product_variant_id']) ? (int) $row['product_variant_id'] : null;
                if ($variantId !== null && $variantId < 1) {
                    $variantId = null;
                }

                try {
                    $this->add($user, $productId, $variantId);
                } catch (DomainException) {
                    // Skip unpublished / invalid guest leftovers.
                    continue;
                }
            }

            return $this->listItems($user);
        });
    }

    /**
     * @return array<string, mixed>
     */
    private function presentItem(WishlistItem $item): array
    {
        $product = $item->product;
        $variant = $item->variant
            ?? ($product?->relationLoaded('variants')
                ? ($product->variants->firstWhere('is_default', true) ?? $product->variants->first())
                : null);

        $unavailable = ! $product || ! $product->isPubliclyVisible();
        $priceMinor = (int) ($variant?->price_amount_minor ?? $product?->default_price_amount_minor ?? 0);
        $compareMinor = $variant?->compare_at_amount_minor !== null
            ? (int) $variant->compare_at_amount_minor
            : null;
        $currency = (string) ($product?->currency_code ?? 'BDT');

        $availableQty = 0;
        if ($variant && $variant->relationLoaded('inventoryBalances')) {
            $availableQty = StockStatus::variantAvailable($variant);
        } elseif ($product && $product->relationLoaded('variants')) {
            $availableQty = (int) $product->variants->sum(fn ($v) => StockStatus::variantAvailable($v));
        }

        $availability = $unavailable
            ? 'out_of_stock'
            : StockStatus::forQuantity($availableQty, $product?->low_stock_threshold);

        $media = $product?->relationLoaded('media')
            ? ($product->media->firstWhere('is_primary', true) ?? $product->media->first())
            : null;
        $imageUrl = $media?->url() ?: '/placeholders/product.svg';
        $imageAlt = $media?->alt_text ?: ($product?->name ?? 'Unavailable');

        return [
            'id' => (string) $item->id,
            'product_id' => (string) $item->product_id,
            'productId' => (string) $item->product_id,
            'variant_id' => $item->product_variant_id !== null ? (string) $item->product_variant_id : null,
            'variantId' => $item->product_variant_id !== null ? (string) $item->product_variant_id : null,
            'added_at' => optional($item->created_at)?->toIso8601String(),
            'addedAt' => optional($item->created_at)?->toIso8601String(),
            'title' => $product?->name ?? 'Unavailable product',
            'slug' => $product?->slug ?? '',
            'image_url' => $imageUrl,
            'imageUrl' => $imageUrl,
            'image_alt' => $imageAlt,
            'imageAlt' => $imageAlt,
            'brand' => $product?->brand?->name,
            'price' => [
                'amount' => (float) Money::toMajor($priceMinor),
                'currency' => $currency,
            ],
            'compare_at_price' => $compareMinor !== null ? [
                'amount' => (float) Money::toMajor($compareMinor),
                'currency' => $currency,
            ] : null,
            'compareAtPrice' => $compareMinor !== null ? [
                'amount' => (float) Money::toMajor($compareMinor),
                'currency' => $currency,
            ] : null,
            'availability' => $availability,
            'unavailable' => $unavailable || $availability === 'out_of_stock',
        ];
    }
}
