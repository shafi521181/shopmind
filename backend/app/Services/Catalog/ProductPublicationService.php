<?php

namespace App\Services\Catalog;

use App\Enums\ProductStatus;
use App\Enums\VariantStatus;
use App\Exceptions\DomainException;
use App\Models\Product;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Support\Facades\DB;

class ProductPublicationService
{
    public function __construct(
        private readonly AuditLogger $audit,
    ) {}

    public function transition(Product $product, ProductStatus $next, ?User $actor = null, ?string $ip = null, ?string $correlationId = null): Product
    {
        $current = $product->status instanceof ProductStatus
            ? $product->status
            : ProductStatus::from((string) $product->status);

        if (! $current->canTransitionTo($next)) {
            throw new DomainException(
                "Cannot transition product from {$current->value} to {$next->value}.",
                422,
                'invalid_status_transition',
            );
        }

        if ($next === ProductStatus::Published) {
            $this->assertPublishable($product);
        }

        return DB::transaction(function () use ($product, $current, $next, $actor, $ip, $correlationId) {
            $before = $this->snapshot($product);

            $product->status = $next;
            if ($next === ProductStatus::Published) {
                $product->published_at = $product->published_at ?? now();
            }
            if ($next === ProductStatus::Draft || $next === ProductStatus::Archived) {
                // Keep published_at for history when archiving; clear when returning to draft unpublished.
                if ($next === ProductStatus::Draft) {
                    $product->published_at = null;
                }
            }
            $product->save();

            $this->syncDefaultPrice($product->fresh(['variants']));

            $this->audit->record(
                action: 'catalog.product.'.$next->value,
                subject: $product,
                before: $before,
                after: $this->snapshot($product->fresh()),
                actor: $actor,
                ipAddress: $ip,
                correlationId: $correlationId,
            );

            return $product->fresh(['variants', 'brand', 'category', 'media', 'specifications']);
        });
    }

    public function assertPublishable(Product $product): void
    {
        $product->loadMissing('variants');

        $activeVariants = $product->variants->filter(
            fn ($v) => ($v->status instanceof VariantStatus ? $v->status : VariantStatus::from((string) $v->status)) === VariantStatus::Active
        );

        if ($activeVariants->isEmpty()) {
            throw new DomainException(
                'A product requires at least one active variant with a SKU before publication.',
                422,
                'product_not_publishable',
            );
        }

        foreach ($activeVariants as $variant) {
            if ($variant->sku === null || $variant->sku === '') {
                throw new DomainException('Every active variant must have a SKU.', 422, 'variant_sku_required');
            }
            if ((int) $variant->price_amount_minor < 0) {
                throw new DomainException('Variant prices must be non-negative minor units.', 422, 'invalid_price');
            }
        }
    }

    public function syncDefaultPrice(Product $product): void
    {
        $default = $product->defaultVariant();
        $product->forceFill([
            'default_price_amount_minor' => $default?->price_amount_minor,
            'currency_code' => $default?->currency_code ?? $product->currency_code ?? 'BDT',
        ])->save();
    }

    /**
     * @return array<string, mixed>
     */
    private function snapshot(Product $product): array
    {
        return [
            'id' => $product->id,
            'status' => $product->status instanceof ProductStatus ? $product->status->value : $product->status,
            'published_at' => optional($product->published_at)?->toIso8601String(),
            'default_price_amount_minor' => $product->default_price_amount_minor,
            'slug' => $product->slug,
        ];
    }
}
