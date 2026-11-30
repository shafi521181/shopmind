<?php

namespace App\Services\Inventory;

use App\Exceptions\DomainException;
use App\Models\Supplier;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Support\Str;

class SupplierService
{
    public function __construct(
        private readonly AuditLogger $audit,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data, ?User $actor = null): Supplier
    {
        $data['code'] = strtoupper($data['code'] ?? Str::slug($data['name'], '_'));
        if (Supplier::withTrashed()->where('code', $data['code'])->exists()) {
            throw new DomainException('Supplier code already exists.', 422, 'supplier_code_taken');
        }

        $supplier = Supplier::query()->create([
            'code' => $data['code'],
            'name' => $data['name'],
            'contact_name' => $data['contact_name'] ?? null,
            'status' => $data['status'] ?? 'active',
            'email' => $data['email'] ?? null,
            'phone' => $data['phone'] ?? null,
            'address' => $data['address'] ?? null,
            'currency_code' => $data['currency_code'] ?? 'BDT',
            'payment_terms' => $data['payment_terms'] ?? null,
            'internal_notes' => $data['internal_notes'] ?? null,
            'meta' => $data['meta'] ?? null,
        ]);

        $this->audit->record(
            action: 'inventory.supplier.created',
            subject: $supplier,
            before: null,
            after: $supplier->only(['id', 'code', 'name']),
            actor: $actor,
        );

        return $supplier;
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(Supplier $supplier, array $data, ?User $actor = null): Supplier
    {
        $before = $supplier->only([
            'name', 'contact_name', 'status', 'email', 'phone',
            'address', 'currency_code', 'payment_terms', 'internal_notes',
        ]);
        unset($data['code']);
        $supplier->fill($data)->save();

        $this->audit->record(
            action: 'inventory.supplier.updated',
            subject: $supplier,
            before: $before,
            after: $supplier->only(array_keys($before)),
            actor: $actor,
        );

        return $supplier->fresh();
    }

    /**
     * @param  list<array{product_variant_id: int, supplier_sku?: string|null, unit_cost_amount_minor?: int|null, lead_time_days?: int|null, is_preferred?: bool}>  $items
     */
    public function syncVariants(Supplier $supplier, array $items, ?User $actor = null): Supplier
    {
        $sync = [];
        foreach ($items as $row) {
            $sync[(int) $row['product_variant_id']] = [
                'supplier_sku' => $row['supplier_sku'] ?? null,
                'unit_cost_amount_minor' => isset($row['unit_cost_amount_minor']) ? (int) $row['unit_cost_amount_minor'] : null,
                'lead_time_days' => isset($row['lead_time_days']) ? (int) $row['lead_time_days'] : null,
                'is_preferred' => (bool) ($row['is_preferred'] ?? false),
            ];
        }

        $supplier->variants()->sync($sync);

        $this->audit->record(
            action: 'inventory.supplier.variants_synced',
            subject: $supplier,
            before: null,
            after: ['count' => count($sync)],
            actor: $actor,
        );

        return $supplier->fresh(['variants.product']);
    }
}
