<?php

namespace App\Services\Catalog;

use App\Exceptions\DomainException;
use App\Models\Attribute;
use App\Models\AttributeOption;
use App\Models\ProductAttributeValue;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AttributeService
{
    /** Locales stored in *_translations. English is the base `name` / `label` column. */
    public const TRANSLATION_LOCALES = ['bn'];

    public function __construct(
        private readonly AuditLogger $audit,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data, ?User $actor = null, ?string $ip = null, ?string $correlationId = null): Attribute
    {
        return DB::transaction(function () use ($data, $actor, $ip, $correlationId) {
            $options = $data['options'] ?? [];
            unset($data['options']);

            $data['name'] = trim((string) $data['name']);
            $this->assertNameAvailable($data['name']);
            if (filled($data['code'] ?? null)) {
                $data['code'] = Str::snake($data['code']);
                if (Attribute::query()->where('code', $data['code'])->exists()) {
                    throw new DomainException('Attribute code already exists.', 422, 'attribute_code_taken');
                }
            } else {
                $data['code'] = $this->uniqueAttributeCode($data['name']);
            }
            if (array_key_exists('name_translations', $data)) {
                $data['name_translations'] = self::normalizeTranslations($data['name_translations']);
            }

            $attribute = Attribute::query()->create($data);
            $this->syncOptions($attribute, $options);

            $this->audit->record(
                action: 'catalog.attribute.created',
                subject: $attribute,
                before: null,
                after: $attribute->only(['id', 'code', 'name', 'type']),
                actor: $actor,
                ipAddress: $ip,
                correlationId: $correlationId,
            );

            return $attribute->fresh(['options', 'group']);
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(Attribute $attribute, array $data, ?User $actor = null, ?string $ip = null, ?string $correlationId = null): Attribute
    {
        return DB::transaction(function () use ($attribute, $data, $actor, $ip, $correlationId) {
            $before = $attribute->only([
                'code', 'name', 'type', 'input_type', 'attribute_group_id',
                'is_filterable', 'is_variant_axis', 'sort_order', 'is_active',
            ]);
            $options = $data['options'] ?? null;
            unset($data['options'], $data['code']);

            if (array_key_exists('name', $data)) {
                $data['name'] = trim((string) $data['name']);
                $this->assertNameAvailable($data['name'], $attribute->id);
            }
            if (array_key_exists('name_translations', $data)) {
                $data['name_translations'] = self::normalizeTranslations($data['name_translations']);
            }

            $attribute->fill($data)->save();
            if (is_array($options)) {
                $this->syncOptions($attribute, $options);
            }

            $this->audit->record(
                action: 'catalog.attribute.updated',
                subject: $attribute,
                before: $before,
                after: $attribute->only(array_keys($before)),
                actor: $actor,
                ipAddress: $ip,
                correlationId: $correlationId,
            );

            return $attribute->fresh(['options', 'group']);
        });
    }

    public function delete(Attribute $attribute, ?User $actor = null, ?string $ip = null, ?string $correlationId = null): void
    {
        if ($attribute->productValues()->exists()) {
            throw new DomainException('Attribute is used by existing products. Deactivate it instead.', 422, 'attribute_in_use');
        }

        DB::transaction(function () use ($attribute, $actor, $ip, $correlationId) {
            $before = $attribute->only(['id', 'code']);
            $attribute->options()->delete();
            $attribute->delete();
            $this->audit->record(
                action: 'catalog.attribute.deleted',
                subject: $attribute,
                before: $before,
                after: null,
                actor: $actor,
                ipAddress: $ip,
                correlationId: $correlationId,
            );
        });
    }

    /**
     * Bulk option sync (legacy attribute form). Matches by `value`, so existing IDs are kept;
     * refuses to drop a value that product or variant rows still reference.
     *
     * @param  list<array{value: string, label: string, sort_order?: int}>  $options
     */
    public function syncOptions(Attribute $attribute, array $options): void
    {
        $existing = $attribute->options()->get()->keyBy('value');
        $keptValues = [];

        foreach ($options as $index => $option) {
            $val = trim((string) $option['value']);
            if ($val === '') {
                continue;
            }
            $keptValues[] = $val;
            $found = $existing->get($val);
            if ($found) {
                $found->update([
                    'label' => $option['label'],
                    'sort_order' => $option['sort_order'] ?? $index,
                ]);
            } else {
                AttributeOption::query()->create([
                    'attribute_id' => $attribute->id,
                    'value' => $val,
                    'label' => $option['label'],
                    'sort_order' => $option['sort_order'] ?? $index,
                ]);
            }
        }

        $removed = $attribute->options()->whereNotIn('value', $keptValues)->pluck('id');
        if ($removed->isNotEmpty() && ProductAttributeValue::query()->whereIn('attribute_option_id', $removed)->exists()) {
            throw new DomainException(
                'Some removed values are used by products or variants. Disable them instead of removing them.',
                422,
                'attribute_value_in_use',
            );
        }
        if ($removed->isNotEmpty()) {
            AttributeOption::query()->whereIn('id', $removed)->delete();
        }
    }

    /**
     * Values with usage counts (product rows and distinct variants referencing each value).
     *
     * @return Collection<int, AttributeOption>
     */
    public function values(Attribute $attribute): Collection
    {
        $usage = ProductAttributeValue::query()
            ->where('attribute_id', $attribute->id)
            ->whereNotNull('attribute_option_id')
            ->select('attribute_option_id')
            ->selectRaw('COUNT(DISTINCT product_id) as products_count')
            ->selectRaw('COUNT(DISTINCT product_variant_id) as variants_count')
            ->groupBy('attribute_option_id')
            ->get()
            ->keyBy('attribute_option_id');

        return $attribute->options()->orderBy('id')->get()->each(function (AttributeOption $o) use ($usage): void {
            $row = $usage->get($o->id);
            $o->setAttribute('products_count', (int) ($row->products_count ?? 0));
            $o->setAttribute('variants_count', (int) ($row->variants_count ?? 0));
        });
    }

    /**
     * @param  array{label: string, value?: string|null, label_translations?: array<string, string|null>|null, is_active?: bool}  $data
     */
    public function createValue(Attribute $attribute, array $data, ?User $actor = null, ?string $ip = null, ?string $correlationId = null): AttributeOption
    {
        return DB::transaction(function () use ($attribute, $data, $actor, $ip, $correlationId) {
            $label = trim($data['label']);
            $code = $this->valueCode($attribute, $data['value'] ?? null, $label);
            $this->assertValueAvailable($attribute, $label, $code);

            $option = AttributeOption::query()->create([
                'attribute_id' => $attribute->id,
                'value' => $code,
                'label' => $label,
                'label_translations' => self::normalizeTranslations($data['label_translations'] ?? null),
                'is_active' => $data['is_active'] ?? true,
                'sort_order' => ((int) $attribute->options()->max('sort_order')) + ($attribute->options()->exists() ? 1 : 0),
            ]);

            $this->audit->record(
                action: 'catalog.attribute_value.created',
                subject: $attribute,
                before: null,
                after: ['option_id' => $option->id, 'value' => $option->value, 'label' => $option->label],
                actor: $actor,
                ipAddress: $ip,
                correlationId: $correlationId,
            );

            return $option->fresh();
        });
    }

    /**
     * Updates in place, so the value ID (and every variant combination using it) is preserved.
     *
     * @param  array{label?: string, value?: string, label_translations?: array<string, string|null>|null, is_active?: bool}  $data
     */
    public function updateValue(Attribute $attribute, AttributeOption $option, array $data, ?User $actor = null, ?string $ip = null, ?string $correlationId = null): AttributeOption
    {
        $this->assertOwned($attribute, $option);

        return DB::transaction(function () use ($attribute, $option, $data, $actor, $ip, $correlationId) {
            $before = $option->only(['value', 'label', 'label_translations', 'is_active']);
            $patch = [];
            if (array_key_exists('label', $data)) {
                $patch['label'] = trim((string) $data['label']);
            }
            if (array_key_exists('value', $data) && trim((string) $data['value']) !== '') {
                $patch['value'] = Str::slug(trim((string) $data['value']), '_');
                if ($patch['value'] === '') {
                    throw new DomainException('Value code may only use letters, numbers and underscores.', 422, 'attribute_value_code_invalid');
                }
            }
            $this->assertValueAvailable($attribute, $patch['label'] ?? $option->label, $patch['value'] ?? $option->value, $option->id);
            if (array_key_exists('label_translations', $data)) {
                $patch['label_translations'] = self::normalizeTranslations($data['label_translations']);
            }
            if (array_key_exists('is_active', $data)) {
                $patch['is_active'] = (bool) $data['is_active'];
            }

            $option->fill($patch)->save();

            $this->audit->record(
                action: 'catalog.attribute_value.updated',
                subject: $attribute,
                before: ['option_id' => $option->id] + $before,
                after: ['option_id' => $option->id] + $option->only(array_keys($before)),
                actor: $actor,
                ipAddress: $ip,
                correlationId: $correlationId,
            );

            return $option->fresh();
        });
    }

    public function deleteValue(Attribute $attribute, AttributeOption $option, ?User $actor = null, ?string $ip = null, ?string $correlationId = null): void
    {
        $this->assertOwned($attribute, $option);
        $uses = ProductAttributeValue::query()->where('attribute_option_id', $option->id)->count();
        if ($uses > 0) {
            throw new DomainException(
                "“{$option->label}” is used by {$uses} product/variant value(s) and cannot be deleted. Disable it instead.",
                422,
                'attribute_value_in_use',
            );
        }

        DB::transaction(function () use ($attribute, $option, $actor, $ip, $correlationId) {
            $before = ['option_id' => $option->id, 'value' => $option->value, 'label' => $option->label];
            $option->delete();
            $this->audit->record(
                action: 'catalog.attribute_value.deleted',
                subject: $attribute,
                before: $before,
                after: null,
                actor: $actor,
                ipAddress: $ip,
                correlationId: $correlationId,
            );
        });
    }

    /**
     * @param  list<int>  $orderedIds  every value ID of the attribute, in display order
     */
    public function reorderValues(Attribute $attribute, array $orderedIds): void
    {
        $ids = array_values(array_unique(array_map('intval', $orderedIds)));
        $owned = $attribute->options()->pluck('id')->map(fn ($id) => (int) $id)->all();
        sort($owned);
        $given = $ids;
        sort($given);
        if ($given !== $owned) {
            throw new DomainException('Reorder must list every value of this attribute exactly once.', 422, 'attribute_value_order_invalid');
        }

        DB::transaction(function () use ($ids): void {
            foreach ($ids as $index => $id) {
                AttributeOption::query()->whereKey($id)->update(['sort_order' => $index]);
            }
        });
    }

    /**
     * @return array<string, string>|null
     */
    public static function normalizeTranslations(mixed $input): ?array
    {
        if (! is_array($input)) {
            return null;
        }
        $out = [];
        foreach (self::TRANSLATION_LOCALES as $locale) {
            $text = trim((string) ($input[$locale] ?? ''));
            if ($text !== '') {
                $out[$locale] = $text;
            }
        }

        return $out === [] ? null : $out;
    }

    private function assertNameAvailable(string $name, ?int $ignoreId = null): void
    {
        $taken = Attribute::query()
            ->whereRaw('LOWER(name) = ?', [mb_strtolower($name)])
            ->when($ignoreId, fn ($q) => $q->whereKeyNot($ignoreId))
            ->exists();
        if ($taken) {
            throw new DomainException("An attribute named “{$name}” already exists.", 422, 'attribute_name_taken');
        }
    }

    private function assertValueAvailable(Attribute $attribute, string $label, string $code, ?int $ignoreId = null): void
    {
        $siblings = $attribute->options()->when($ignoreId, fn ($q) => $q->whereKeyNot($ignoreId));
        if ((clone $siblings)->whereRaw('LOWER(label) = ?', [mb_strtolower($label)])->exists()) {
            throw new DomainException("“{$label}” already exists for {$attribute->name}.", 422, 'attribute_value_duplicate');
        }
        if ((clone $siblings)->where('value', $code)->exists()) {
            throw new DomainException("The value code “{$code}” is already used by {$attribute->name}.", 422, 'attribute_value_code_taken');
        }
    }

    /**
     * Codes are immutable after creation, so a renamed attribute can still hold the
     * code a new attribute's name would derive; suffix instead of rejecting.
     */
    private function uniqueAttributeCode(string $name): string
    {
        $base = mb_substr(Str::slug($name, '_'), 0, 58) ?: 'attribute';
        $code = $base;
        for ($n = 2; Attribute::query()->where('code', $code)->exists(); $n++) {
            $code = "{$base}_{$n}";
        }

        return $code;
    }

    private function valueCode(Attribute $attribute, ?string $requested, string $label): string
    {
        $code = Str::slug(trim((string) ($requested ?: '')), '_');
        if ($code === '') {
            $code = Str::slug($label, '_');
        }
        if ($code === '') {
            // Labels with no ASCII form (e.g. Bangla-only) still get a stable, unique code.
            $code = 'value_'.((int) $attribute->options()->max('id') + 1);
        }

        return mb_substr($code, 0, 120);
    }

    private function assertOwned(Attribute $attribute, AttributeOption $option): void
    {
        if ((int) $option->attribute_id !== (int) $attribute->id) {
            throw new DomainException('Value does not belong to this attribute.', 404, 'attribute_value_not_found');
        }
    }
}
