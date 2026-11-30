<?php

namespace App\Services\Catalog;

use App\Exceptions\DomainException;
use App\Models\Brand;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class BrandService
{
    public function __construct(
        private readonly AuditLogger $audit,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data, ?User $actor = null, ?string $ip = null, ?string $correlationId = null): Brand
    {
        $this->assertUniqueName((string) $data['name']);

        return DB::transaction(function () use ($data, $actor, $ip, $correlationId) {
            $data['slug'] = $this->uniqueSlug($data['slug'] ?? Str::slug($data['name']));
            $brand = Brand::query()->create($data);

            $this->audit->record(
                action: 'catalog.brand.created',
                subject: $brand,
                before: null,
                after: $brand->only(['id', 'name', 'slug', 'is_active']),
                actor: $actor,
                ipAddress: $ip,
                correlationId: $correlationId,
            );

            return $brand;
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(Brand $brand, array $data, ?User $actor = null, ?string $ip = null, ?string $correlationId = null): Brand
    {
        if (isset($data['name'])) {
            $this->assertUniqueName((string) $data['name'], $brand->id);
        }

        return DB::transaction(function () use ($brand, $data, $actor, $ip, $correlationId) {
            $before = $brand->only(['name', 'slug', 'description', 'is_active', 'logo_path']);
            if (isset($data['slug'])) {
                $data['slug'] = $this->uniqueSlug($data['slug'], $brand->id);
            }
            $brand->fill($data)->save();

            $this->audit->record(
                action: 'catalog.brand.updated',
                subject: $brand,
                before: $before,
                after: $brand->only(array_keys($before)),
                actor: $actor,
                ipAddress: $ip,
                correlationId: $correlationId,
            );

            return $brand->fresh();
        });
    }

    public function delete(Brand $brand, ?User $actor = null, ?string $ip = null, ?string $correlationId = null): void
    {
        if ($brand->products()->exists()) {
            throw new DomainException('Reassign products before deleting this brand.', 422, 'brand_has_products');
        }

        DB::transaction(function () use ($brand, $actor, $ip, $correlationId) {
            $before = $brand->only(['id', 'slug']);
            $brand->delete();
            $this->audit->record(
                action: 'catalog.brand.deleted',
                subject: $brand,
                before: $before,
                after: null,
                actor: $actor,
                ipAddress: $ip,
                correlationId: $correlationId,
            );
        });
    }

    private function assertUniqueName(string $name, ?int $ignoreId = null): void
    {
        $normalized = strtolower(trim($name));
        $exists = Brand::withTrashed()
            ->whereRaw('LOWER(name) = ?', [$normalized])
            ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
            ->exists();
        if ($exists) {
            throw new DomainException('A brand with this name already exists.', 422, 'brand_duplicate_name');
        }
    }

    private function uniqueSlug(string $slug, ?int $ignoreId = null): string
    {
        $base = Str::slug($slug);
        $candidate = $base;
        $i = 1;
        while (
            Brand::withTrashed()
                ->where('slug', $candidate)
                ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
                ->exists()
        ) {
            $candidate = $base.'-'.$i;
            $i++;
        }

        return $candidate;
    }
}
