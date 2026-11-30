<?php

namespace App\Services\Inventory;

use App\Exceptions\DomainException;
use App\Models\User;
use App\Models\Warehouse;
use App\Models\WarehouseBin;
use App\Services\Audit\AuditLogger;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class WarehouseService
{
    public function __construct(
        private readonly AuditLogger $audit,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function createWarehouse(array $data, ?User $actor = null): Warehouse
    {
        return DB::transaction(function () use ($data, $actor) {
            $data['code'] = strtoupper($data['code'] ?? Str::slug($data['name'], '_'));
            if (Warehouse::query()->where('code', $data['code'])->exists()) {
                throw new DomainException('Warehouse code already exists.', 422, 'warehouse_code_taken');
            }

            if (($data['is_default'] ?? false) === true) {
                Warehouse::query()->where('is_default', true)->update(['is_default' => false]);
            }

            $warehouse = Warehouse::query()->create([
                'code' => $data['code'],
                'name' => $data['name'],
                'status' => $data['status'] ?? 'active',
                'division' => $data['division'] ?? null,
                'district' => $data['district'] ?? null,
                'address' => $data['address'] ?? null,
                'phone' => $data['phone'] ?? null,
                'is_default' => (bool) ($data['is_default'] ?? false),
            ]);

            $this->audit->record(
                action: 'inventory.warehouse.created',
                subject: $warehouse,
                before: null,
                after: $warehouse->only(['id', 'code', 'name', 'status']),
                actor: $actor,
            );

            return $warehouse;
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function updateWarehouse(Warehouse $warehouse, array $data, ?User $actor = null): Warehouse
    {
        return DB::transaction(function () use ($warehouse, $data, $actor) {
            $before = $warehouse->only(['name', 'status', 'division', 'district', 'is_default']);

            if (($data['is_default'] ?? false) === true) {
                Warehouse::query()->where('is_default', true)->where('id', '!=', $warehouse->id)->update(['is_default' => false]);
            }

            unset($data['code']);
            $warehouse->fill($data)->save();

            $this->audit->record(
                action: 'inventory.warehouse.updated',
                subject: $warehouse,
                before: $before,
                after: $warehouse->only(array_keys($before)),
                actor: $actor,
            );

            return $warehouse->fresh();
        });
    }

    /**
     * @param  array{code: string, name?: string|null, status?: string}  $data
     */
    public function createBin(Warehouse $warehouse, array $data, ?User $actor = null): WarehouseBin
    {
        $code = strtoupper($data['code']);
        if ($warehouse->bins()->where('code', $code)->exists()) {
            throw new DomainException('Bin code already exists in this warehouse.', 422, 'bin_code_taken');
        }

        $bin = $warehouse->bins()->create([
            'code' => $code,
            'name' => $data['name'] ?? null,
            'status' => $data['status'] ?? 'active',
        ]);

        $this->audit->record(
            action: 'inventory.bin.created',
            subject: $bin,
            before: null,
            after: ['warehouse_id' => $warehouse->id, 'code' => $bin->code],
            actor: $actor,
        );

        return $bin;
    }
}
