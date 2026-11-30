<?php

namespace App\Services\Catalog;

use App\Enums\CatalogBulkJobStatus;
use App\Enums\StaffRole;
use App\Exceptions\DomainException;
use App\Jobs\Catalog\ProcessCatalogImportJob;
use App\Models\Attribute;
use App\Models\AttributeOption;
use App\Models\Brand;
use App\Models\CatalogBulkJob;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductMedia;
use App\Models\ProductVariant;
use App\Models\User;
use App\Support\Catalog\CatalogSpreadsheet;
use App\Support\Money;
use App\Support\RichTextSanitizer;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Normalizer;

class CatalogTransferService
{
    public const MAX_ROWS = 2000;

    public const MAX_BYTES = 2_000_000;

    public function __construct(
        private readonly ProductCatalogService $catalog,
        private readonly ProductPublicationService $publication,
    ) {}

    /**
     * @param  array<string, string>  $columnMap
     */
    public function preview(UploadedFile $file, string $mode, array $columnMap, User $actor): CatalogBulkJob
    {
        if ($file->getSize() > self::MAX_BYTES) {
            throw new DomainException('The file is larger than 2 MB.', 422, 'file_too_large');
        }
        $extension = strtolower($file->getClientOriginalExtension() ?: $file->extension());
        if (! in_array($extension, ['csv', 'xlsx'], true)) {
            throw new DomainException('Upload a CSV or XLSX file.', 422, 'unsupported_file');
        }
        if (! in_array($mode, ['create_only', 'update_existing', 'upsert'], true)) {
            throw new DomainException('Choose create_only, update_existing, or upsert.', 422, 'invalid_mode');
        }

        $stored = $file->storeAs('catalog-imports', Str::uuid()->toString().'.'.$extension);
        $path = Storage::path($stored);
        $parsed = CatalogSpreadsheet::read($path, $extension);
        $plan = $this->plan($parsed['headers'], $parsed['rows'], $mode, $columnMap);

        return CatalogBulkJob::query()->create([
            'job_uuid' => (string) Str::uuid(),
            'idempotency_key' => hash('sha256', $stored.'|'.$mode.'|'.json_encode($columnMap)),
            'requested_by' => $actor->id,
            'status' => $plan['blocking'] === 0 ? CatalogBulkJobStatus::Ready : CatalogBulkJobStatus::Failed,
            'total' => $plan['rows'],
            'processed' => 0,
            'failed' => $plan['blocking'],
            'payload' => [
                'kind' => 'catalog_import',
                'phase' => 'preview',
                'mode' => $mode,
                'filename' => $this->safeName($file->getClientOriginalName()),
                'file_type' => $extension,
                'stored_path' => $stored,
                'summary' => $plan['summary'],
                'errors' => array_slice($plan['errors'], 0, 500),
                'preview' => array_slice($plan['preview'], 0, 50),
                'groups' => $plan['groups'],
                'applied' => [],
            ],
            'errors' => array_slice($plan['errors'], 0, 500),
        ]);
    }

    public function execute(CatalogBulkJob $job, User $actor, bool $acknowledgePrices): CatalogBulkJob
    {
        $this->assertOwner($job, $actor);
        $payload = $job->payload ?? [];
        if (($payload['kind'] ?? '') !== 'catalog_import' || ($payload['phase'] ?? '') === 'done') {
            return $job;
        }
        if (in_array($job->status, [CatalogBulkJobStatus::Cancelled, CatalogBulkJobStatus::Completed, CatalogBulkJobStatus::Processing], true)) {
            return $job;
        }
        if (($job->failed ?? 0) > 0 || $job->status === CatalogBulkJobStatus::Failed) {
            throw new DomainException('Fix the validation errors before importing.', 422, 'import_not_ready');
        }
        if (($payload['summary']['price_changes'] ?? 0) > 0 && ! $acknowledgePrices) {
            throw new DomainException('Confirm the price changes before importing.', 422, 'price_confirmation_required');
        }
        $payload['phase'] = 'queued';
        $payload['acknowledge_price_changes'] = $acknowledgePrices;
        $job->forceFill(['status' => CatalogBulkJobStatus::Pending, 'payload' => $payload])->save();
        ProcessCatalogImportJob::dispatch($job->id);

        return $job->fresh();
    }

    public function process(CatalogBulkJob $job): void
    {
        $payload = $job->payload ?? [];
        if (($payload['kind'] ?? '') !== 'catalog_import' || ($payload['phase'] ?? '') === 'done' || $job->status === CatalogBulkJobStatus::Cancelled) {
            return;
        }
        $job->forceFill(['status' => CatalogBulkJobStatus::Processing, 'started_at' => $job->started_at ?? now()])->save();
        $applied = $payload['applied'] ?? [];
        $createdProducts = (int) ($payload['summary']['created_products'] ?? 0);
        $updatedProducts = (int) ($payload['summary']['updated_products'] ?? 0);
        $createdVariants = (int) ($payload['summary']['created_variants'] ?? 0);
        $updatedVariants = (int) ($payload['summary']['updated_variants'] ?? 0);
        $failed = (int) $job->failed;
        $runtimeErrors = is_array($job->errors) ? $job->errors : [];

        foreach ($payload['groups'] ?? [] as $group) {
            $state = CatalogBulkJob::query()->whereKey($job->id)->value('status');
            if ($state === CatalogBulkJobStatus::Cancelled->value) {
                return;
            }
            $key = (string) $group['key'];
            if (in_array($key, $applied, true)) {
                continue;
            }
            try {
                $result = DB::transaction(function () use ($group, $payload) {
                    return $this->applyGroup($group, (string) $payload['mode']);
                });
                $applied[] = $key;
                $createdProducts += $result['created_product'];
                $updatedProducts += $result['updated_product'];
                $createdVariants += $result['created_variants'];
                $updatedVariants += $result['updated_variants'];
            } catch (\Throwable $e) {
                $failed++;
                $runtimeErrors[] = [
                    'row' => $group['line'] ?? null,
                    'column' => 'product_group',
                    'code' => 'group_failed',
                    'message' => 'This product group was not saved.',
                    'value' => $key,
                ];
                report($e);
            }
            $payload['applied'] = $applied;
            $payload['summary']['created_products'] = $createdProducts;
            $payload['summary']['updated_products'] = $updatedProducts;
            $payload['summary']['created_variants'] = $createdVariants;
            $payload['summary']['updated_variants'] = $updatedVariants;
            CatalogBulkJob::query()->whereKey($job->id)->update([
                'processed' => count($applied),
                'failed' => $failed,
                'payload->applied' => $applied,
                'payload->summary->created_products' => $createdProducts,
                'payload->summary->updated_products' => $updatedProducts,
                'payload->summary->created_variants' => $createdVariants,
                'payload->summary->updated_variants' => $updatedVariants,
            ]);
        }

        $payload['phase'] = 'done';
        $payload['summary']['created_products'] = $createdProducts;
        $payload['summary']['updated_products'] = $updatedProducts;
        $payload['summary']['created_variants'] = $createdVariants;
        $payload['summary']['updated_variants'] = $updatedVariants;
        $this->deleteStored($payload['stored_path'] ?? null);
        $job->forceFill([
            'status' => $failed > 0
                ? ($createdProducts + $updatedProducts > 0 ? CatalogBulkJobStatus::Completed : CatalogBulkJobStatus::Failed)
                : CatalogBulkJobStatus::Completed,
            'finished_at' => now(),
            'payload' => $payload,
            'errors' => $runtimeErrors,
        ])->save();
    }

    public function cancel(CatalogBulkJob $job, User $actor): CatalogBulkJob
    {
        $this->assertOwner($job, $actor);
        $payload = $job->payload ?? [];
        if (in_array($job->status, [CatalogBulkJobStatus::Completed, CatalogBulkJobStatus::Failed, CatalogBulkJobStatus::Cancelled], true) && ($payload['phase'] ?? '') === 'done') {
            return $job;
        }
        $payload['cancel'] = true;
        $this->deleteStored($payload['stored_path'] ?? null);
        $job->forceFill([
            'status' => CatalogBulkJobStatus::Cancelled,
            'finished_at' => now(),
            'payload' => $payload,
        ])->save();

        return $job->fresh();
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return array{filename: string, content: string, format: string}
     */
    public function export(array $filters, string $format): array
    {
        $query = Product::query()->with(['brand', 'category', 'variants.attributeValues.attribute', 'variants.attributeValues.option']);
        if (! empty($filters['ids'])) {
            $query->whereIn('id', $filters['ids']);
        }
        if (! empty($filters['category_id'])) {
            $query->where('category_id', $filters['category_id']);
        }
        if (! empty($filters['brand_id'])) {
            $query->where('brand_id', $filters['brand_id']);
        }
        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }
        if (! empty($filters['product_type'])) {
            $query->where('product_type', $filters['product_type']);
        }
        $rows = [];
        foreach ($query->orderBy('id')->limit(self::MAX_ROWS)->get() as $product) {
            foreach ($product->variants as $variant) {
                $rows[] = $this->exportRow($product, $variant);
            }
            if ($product->variants->isEmpty()) {
                $rows[] = $this->exportRow($product, null);
            }
        }
        $content = $format === 'xlsx'
            ? CatalogSpreadsheet::writeXlsx($rows)
            : CatalogSpreadsheet::writeCsv($rows);

        return [
            'filename' => 'catalog-export.'.($format === 'xlsx' ? 'xlsx' : 'csv'),
            'content' => $format === 'xlsx' ? base64_encode($content) : $content,
            'format' => $format === 'xlsx' ? 'xlsx' : 'csv',
            'encoding' => $format === 'xlsx' ? 'base64' : 'utf-8',
        ];
    }

    public function template(string $format): array
    {
        $example = [[
            'product_group' => 'SAMPLE-LAMP',
            'product_name' => 'নমুনা ডেস্ক ল্যাম্প',
            'product_slug' => 'sample-desk-lamp',
            'brand' => 'Existing Brand Name',
            'category' => 'Existing Category Name',
            'summary' => 'Synthetic template row. Do not import into the shared catalog.',
            'description' => 'Example only.',
            'status' => 'draft',
            'variant_sku' => 'SAMPLE-LAMP-GREEN',
            'variant_name' => 'Green',
            'variant_attributes' => 'Color=Green',
            'price' => '1250.00',
            'compare_at_price' => '1500.00',
            'weight_grams' => '800',
            'media_ids' => '',
            'seo_title' => 'Sample desk lamp',
            'seo_description' => 'Template example',
        ]];

        return $this->pack('catalog-import-template', $example, $format);
    }

    public function errorReport(CatalogBulkJob $job, User $actor): string
    {
        $this->assertOwner($job, $actor);
        $handle = fopen('php://temp', 'r+');
        fputcsv($handle, ['row', 'column', 'code', 'message', 'value']);
        foreach ($job->errors ?? [] as $error) {
            fputcsv($handle, [
                $error['row'] ?? '',
                $error['column'] ?? '',
                $error['code'] ?? '',
                $error['message'] ?? '',
                CatalogSpreadsheet::isFormula((string) ($error['value'] ?? ''))
                    ? "'".$error['value']
                    : ($error['value'] ?? ''),
            ]);
        }
        rewind($handle);
        $csv = stream_get_contents($handle);
        fclose($handle);

        return $csv === false ? '' : $csv;
    }

    /**
     * @param  list<string>  $headers
     * @param  list<array{line: int, cells: array<string, string>, formulas: list<string>, numeric: list<string>}>  $rows
     * @param  array<string, string>  $columnMap
     * @return array{rows: int, blocking: int, errors: list<array<string, mixed>>, preview: list<array<string, mixed>>, groups: list<array<string, mixed>>, summary: array<string, int>}
     */
    private function plan(array $headers, array $rows, string $mode, array $columnMap): array
    {
        $canonical = $this->headerMap($headers, $columnMap);
        $missing = array_diff(['product_group', 'product_name', 'brand', 'category', 'variant_sku', 'price'], array_values($canonical));
        $errors = [];
        foreach ($missing as $field) {
            $errors[] = $this->issue(1, $field, 'missing_column', 'Required column is missing.', '');
        }
        if (count($rows) > self::MAX_ROWS) {
            $errors[] = $this->issue(0, 'file', 'too_many_rows', 'A file can contain at most 2000 data rows.', (string) count($rows));
        }
        $brands = $this->lookup(Brand::query()->get(['id', 'name']));
        $categories = $this->lookup(Category::query()->get(['id', 'name']));
        $attributes = Attribute::query()->with('options')->get();
        $groups = [];
        $seenSku = [];
        foreach ($rows as $row) {
            $cells = [];
            foreach ($canonical as $source => $target) {
                $cells[$target] = $this->normalize($row['cells'][$source] ?? '');
            }
            foreach ($row['formulas'] as $source) {
                $target = $canonical[$source] ?? $source;
                $errors[] = $this->issue($row['line'], $target, 'formula_rejected', 'Spreadsheet formulas are not imported.', '');
            }
            if (in_array('variant_sku', $row['numeric'], true) || in_array($canonical['variant_sku'] ?? '', [], true)) {
                // numeric flags use source header names
            }
            foreach ($row['numeric'] as $source) {
                if (($canonical[$source] ?? '') === 'variant_sku') {
                    $errors[] = $this->issue($row['line'], 'variant_sku', 'sku_must_be_text', 'Format the SKU column as text so leading zeros are kept.', $cells['variant_sku'] ?? '');
                }
            }
            $sku = strtoupper(trim($cells['variant_sku'] ?? ''));
            if ($sku !== '' && isset($seenSku[$sku])) {
                $errors[] = $this->issue($row['line'], 'variant_sku', 'duplicate_sku_in_file', 'This SKU is repeated in the file.', $sku);
            }
            $seenSku[$sku] = $row['line'];
            $groupKey = trim($cells['product_group'] ?? '');
            if ($groupKey === '') {
                $errors[] = $this->issue($row['line'], 'product_group', 'required', 'Enter a product group so variant rows stay together.', '');
            }
            $groups[$groupKey][] = ['line' => $row['line'], 'cells' => $cells];
        }

        $planned = [];
        $summary = [
            'rows' => count($rows),
            'valid_rows' => count($rows),
            'products_to_create' => 0,
            'products_to_update' => 0,
            'variants_to_create' => 0,
            'variants_to_update' => 0,
            'price_changes' => 0,
            'publication_changes' => 0,
            'inventory_changes' => 0,
            'unknown_brands' => 0,
            'unknown_categories' => 0,
            'created_products' => 0,
            'updated_products' => 0,
            'created_variants' => 0,
            'updated_variants' => 0,
        ];
        $preview = [];
        foreach ($groups as $key => $members) {
            if ($key === '') {
                continue;
            }
            $built = $this->inspectGroup($key, $members, $mode, $brands, $categories, $attributes, $errors, $summary);
            if ($built !== null) {
                $planned[] = $built;
                if (count($preview) < 50) {
                    $preview[] = [
                        'line' => $built['line'],
                        'product_group' => $key,
                        'product_name' => $built['product']['name'],
                        'action' => $built['action'],
                        'variants' => count($built['variants']),
                    ];
                }
            }
        }
        $blocking = count(array_filter($errors, fn ($error) => ($error['severity'] ?? 'error') === 'error'));
        $summary['valid_rows'] = max(0, count($rows) - count(array_unique(array_column(
            array_filter($errors, fn ($error) => ($error['severity'] ?? 'error') === 'error'),
            'row',
        ))));

        return [
            'rows' => count($rows),
            'blocking' => $blocking,
            'errors' => $errors,
            'preview' => $preview,
            'groups' => $blocking === 0 ? $planned : [],
            'summary' => $summary,
        ];
    }

    /**
     * @param  list<array{line: int, cells: array<string, string>}>  $members
     * @param  array{by_name: array<string, int>, by_id: array<int, int>}  $brands
     * @param  array{by_name: array<string, int>, by_id: array<int, int>}  $categories
     * @param  list<array<string, mixed>>  $errors
     * @param  array<string, int>  $summary
     * @return array<string, mixed>|null
     */
    private function inspectGroup(string $key, array $members, string $mode, array $brands, array $categories, $attributes, array &$errors, array &$summary): ?array
    {
        $first = $members[0]['cells'];
        $line = $members[0]['line'];
        $name = trim($first['product_name'] ?? '');
        if ($name === '' || mb_strlen($name) > 255) {
            $errors[] = $this->issue($line, 'product_name', 'invalid_name', 'Enter a product name of 255 characters or fewer.', $name);
        }
        $brandId = $this->resolveLookup($first['brand'] ?? '', $brands);
        $categoryId = $this->resolveLookup($first['category'] ?? '', $categories);
        if ($brandId === null) {
            $summary['unknown_brands']++;
            $errors[] = $this->issue($line, 'brand', 'unknown_brand', 'This brand does not exist. Create it before importing.', $first['brand'] ?? '');
        }
        if ($categoryId === null) {
            $summary['unknown_categories']++;
            $errors[] = $this->issue($line, 'category', 'unknown_category', 'This category does not exist. Create it before importing.', $first['category'] ?? '');
        }
        $status = strtolower(trim($first['status'] ?? ''));
        if ($status !== '' && $status !== 'draft') {
            $summary['publication_changes']++;
            $errors[] = $this->issue($line, 'status', 'publication_not_allowed', 'Imported products stay draft. Change publication after review.', $status);
        }
        if (isset($first['stock_quantity']) && trim($first['stock_quantity']) !== '') {
            $errors[] = $this->issue($line, 'stock_quantity', 'inventory_ignored', 'Stock is not changed by catalog import.', $first['stock_quantity'], 'warning');
        }
        $description = $first['description'] ?? '';
        if (preg_match('/<\s*script\b/i', $description)) {
            $errors[] = $this->issue($line, 'description', 'unsafe_html', 'Script markup is not allowed.', '');
        }
        $variants = [];
        $combinations = [];
        $existingProduct = null;
        foreach ($members as $member) {
            $cells = $member['cells'];
            $sku = strtoupper(trim($cells['variant_sku'] ?? ''));
            if ($sku === '' || strlen($sku) > 64) {
                $errors[] = $this->issue($member['line'], 'variant_sku', 'invalid_sku', 'Enter a variant SKU of 64 characters or fewer.', $cells['variant_sku'] ?? '');
                continue;
            }
            $price = $this->money($cells['price'] ?? '', $member['line'], 'price', true, $errors);
            $compare = $this->money($cells['compare_at_price'] ?? '', $member['line'], 'compare_at_price', false, $errors);
            if ($price !== null && $compare !== null && $compare < $price) {
                $errors[] = $this->issue($member['line'], 'compare_at_price', 'compare_at_below_price', 'Compare-at price must be at least the selling price.', $cells['compare_at_price'] ?? '');
            }
            $attrs = $this->attributes($cells['variant_attributes'] ?? '', $member['line'], $attributes, $errors);
            $signature = implode('|', array_map(fn ($attr) => $attr['attribute_id'].':'.$attr['attribute_option_id'], $attrs));
            if ($signature !== '' && isset($combinations[$signature])) {
                $errors[] = $this->issue($member['line'], 'variant_attributes', 'duplicate_combination', 'This attribute combination is repeated on the product.', $cells['variant_attributes'] ?? '');
            }
            $combinations[$signature] = true;
            $existing = ProductVariant::withTrashed()->where('sku', $sku)->first();
            if ($existing && $existingProduct === null) {
                $existingProduct = $existing->product_id;
            }
            if ($existing && $existingProduct !== null && (int) $existing->product_id !== (int) $existingProduct) {
                $errors[] = $this->issue($member['line'], 'variant_sku', 'product_mismatch', 'These SKUs belong to different products.', $sku);
            }
            $action = $existing ? 'update' : 'create';
            if ($existing && $mode === 'create_only') {
                $errors[] = $this->issue($member['line'], 'variant_sku', 'sku_exists', 'Create-only import rejected an existing SKU.', $sku);
            }
            if (! $existing && $mode === 'update_existing') {
                $errors[] = $this->issue($member['line'], 'variant_sku', 'sku_missing', 'Update-only import could not find this SKU.', $sku);
            }
            if ($existing && (int) $existing->price_amount_minor !== (int) $price) {
                $summary['price_changes']++;
            }
            $variants[] = [
                'line' => $member['line'],
                'action' => $action,
                'variant_id' => $existing?->id,
                'sku' => $sku,
                'name' => mb_substr(trim($cells['variant_name'] ?? '') ?: $sku, 0, 255),
                'price_amount_minor' => $price,
                'compare_at_amount_minor' => $compare,
                'weight_grams' => $this->grams($cells['weight_grams'] ?? '', $member['line'], $errors),
                'attribute_values' => $attrs,
            ];
            $summary[$action === 'create' ? 'variants_to_create' : 'variants_to_update']++;
        }
        $productAction = $existingProduct ? 'update' : 'create';
        if ($productAction === 'create') {
            $summary['products_to_create']++;
        } else {
            $summary['products_to_update']++;
        }
        $media = $this->mediaIds($first['media_ids'] ?? '', $line, $existingProduct, $errors);

        return [
            'key' => $key,
            'line' => $line,
            'action' => $productAction,
            'product_id' => $existingProduct,
            'product' => [
                'name' => $name,
                'slug' => trim($first['product_slug'] ?? ''),
                'brand_id' => $brandId,
                'category_id' => $categoryId,
                'summary' => mb_substr($first['summary'] ?? '', 0, 1000),
                'description' => RichTextSanitizer::sanitize($description),
                'seo_title' => mb_substr($first['seo_title'] ?? '', 0, 255),
                'seo_description' => mb_substr($first['seo_description'] ?? '', 0, 500),
                'product_type' => count($variants) > 1 ? 'variable' : 'simple',
            ],
            'media_ids' => $media,
            'variants' => $variants,
        ];
    }

    /**
     * @param  array<string, mixed>  $group
     * @return array{created_product: int, updated_product: int, created_variants: int, updated_variants: int}
     */
    private function applyGroup(array $group, string $mode): array
    {
        $createdProduct = 0;
        $updatedProduct = 0;
        $createdVariants = 0;
        $updatedVariants = 0;
        $product = $group['product_id'] ? Product::query()->find($group['product_id']) : null;
        $slug = trim((string) ($group['product']['slug'] ?? ''));
        if (Str::slug($slug) === '') {
            $slug = Str::slug((string) $group['key']) ?: 'catalog-item';
        }
        $data = array_filter([
            'name' => $group['product']['name'],
            'slug' => $slug,
            'brand_id' => $group['product']['brand_id'],
            'category_id' => $group['product']['category_id'],
            'summary' => $group['product']['summary'],
            'description' => $group['product']['description'],
            'seo_title' => $group['product']['seo_title'],
            'seo_description' => $group['product']['seo_description'],
            'product_type' => $group['product']['product_type'],
            'currency_code' => 'BDT',
        ], fn ($value) => $value !== null && $value !== '');

        if (! $product) {
            if ($mode === 'update_existing') {
                throw new DomainException('The product to update was not found.', 422, 'missing_product');
            }
            $variant = $group['variants'][0];
            $data['variants'] = [[
                'sku' => $variant['sku'],
                'name' => $variant['name'],
                'price_amount_minor' => $variant['price_amount_minor'],
                'compare_at_amount_minor' => $variant['compare_at_amount_minor'],
                'weight_grams' => $variant['weight_grams'],
                'attribute_values' => $variant['attribute_values'],
                'is_default' => true,
            ]];
            $product = $this->catalog->create($data);
            $createdProduct = 1;
            $createdVariants = 1;
            $group['variants'][0]['variant_id'] = $product->variants()->where('sku', $variant['sku'])->value('id');
            $remaining = array_slice($group['variants'], 1);
        } else {
            $this->catalog->update($product, $data);
            $updatedProduct = 1;
            $remaining = $group['variants'];
        }

        foreach ($remaining as $variant) {
            if ($variant['action'] === 'update' && $variant['variant_id']) {
                $model = ProductVariant::query()->find($variant['variant_id']);
                if ($model) {
                    $this->catalog->updateVariant($model, [
                        'name' => $variant['name'],
                        'price_amount_minor' => $variant['price_amount_minor'],
                        'compare_at_amount_minor' => $variant['compare_at_amount_minor'],
                        'weight_grams' => $variant['weight_grams'],
                        'attribute_values' => $variant['attribute_values'],
                    ]);
                    $updatedVariants++;
                }
                continue;
            }
            $this->catalog->createVariant($product->fresh(), [
                'sku' => $variant['sku'],
                'name' => $variant['name'],
                'price_amount_minor' => $variant['price_amount_minor'],
                'compare_at_amount_minor' => $variant['compare_at_amount_minor'],
                'weight_grams' => $variant['weight_grams'],
                'attribute_values' => $variant['attribute_values'],
            ]);
            $createdVariants++;
        }

        return compact('createdProduct', 'updatedProduct', 'createdVariants', 'updatedVariants')
            + ['created_product' => $createdProduct, 'updated_product' => $updatedProduct, 'created_variants' => $createdVariants, 'updated_variants' => $updatedVariants];
    }

    /**
     * @param  list<string>  $headers
     * @param  array<string, string>  $columnMap
     * @return array<string, string>
     */
    private function headerMap(array $headers, array $columnMap): array
    {
        $map = [];
        $wanted = array_flip(CatalogSpreadsheet::HEADERS);
        foreach ($headers as $header) {
            $target = $columnMap[$header] ?? $header;
            if (isset($wanted[$target]) || $target === 'stock_quantity') {
                $map[$header] = $target;
            }
        }

        return $map;
    }

    /**
     * @param  \Illuminate\Support\Collection<int, Brand|Category>  $models
     * @return array{by_name: array<string, int>, by_id: array<int, int>}
     */
    private function lookup($models): array
    {
        $byName = [];
        $byId = [];
        foreach ($models as $model) {
            $byName[$this->key((string) $model->name)] = (int) $model->id;
            $byId[(int) $model->id] = (int) $model->id;
        }

        return ['by_name' => $byName, 'by_id' => $byId];
    }

    /**
     * @param  array{by_name: array<string, int>, by_id: array<int, int>}  $lookup
     */
    private function resolveLookup(string $value, array $lookup): ?int
    {
        $value = trim($value);
        if ($value === '') {
            return null;
        }
        if (ctype_digit($value) && isset($lookup['by_id'][(int) $value])) {
            return $lookup['by_id'][(int) $value];
        }

        return $lookup['by_name'][$this->key($value)] ?? null;
    }

    /**
     * @param  list<array<string, mixed>>  $errors
     * @return list<array{attribute_id: int, attribute_option_id: int}>
     */
    private function attributes(string $raw, int $line, $attributes, array &$errors): array
    {
        if (trim($raw) === '') {
            return [];
        }
        $resolved = [];
        foreach (explode(';', $raw) as $pair) {
            if (! str_contains($pair, '=')) {
                $errors[] = $this->issue($line, 'variant_attributes', 'invalid_attributes', 'Use Attribute=Value pairs separated by semicolons.', $pair);
                continue;
            }
            [$name, $label] = array_map('trim', explode('=', $pair, 2));
            $attribute = $attributes->first(fn ($item) => $this->key($item->name) === $this->key($name));
            $option = $attribute?->options->first(fn ($item) => $this->key($item->label) === $this->key($label));
            if (! $attribute || ! $option) {
                $errors[] = $this->issue($line, 'variant_attributes', 'unknown_attribute', 'This attribute value does not exist.', trim($pair));
                continue;
            }
            $resolved[] = ['attribute_id' => (int) $attribute->id, 'attribute_option_id' => (int) $option->id];
        }

        return $resolved;
    }

    /**
     * @param  list<array<string, mixed>>  $errors
     * @return list<int>
     */
    private function mediaIds(string $raw, int $line, ?int $productId, array &$errors): array
    {
        if (trim($raw) === '') {
            return [];
        }
        if (preg_match('/https?:\/\//i', $raw)) {
            $errors[] = $this->issue($line, 'media_ids', 'remote_media_not_allowed', 'Remote image addresses are not imported.', '');

            return [];
        }
        $ids = [];
        foreach (preg_split('/[|,]/', $raw) ?: [] as $part) {
            $part = trim($part);
            if ($part === '') {
                continue;
            }
            if (! ctype_digit($part) || str_contains($part, '..') || str_contains($part, '/') || str_contains($part, '\\')) {
                $errors[] = $this->issue($line, 'media_ids', 'invalid_media', 'Use existing media IDs only.', $part);
                continue;
            }
            if (in_array((int) $part, $ids, true)) {
                $errors[] = $this->issue($line, 'media_ids', 'duplicate_media', 'This media ID is repeated.', $part);
                continue;
            }
            $media = ProductMedia::query()->find((int) $part);
            if (! $media || $productId === null || (int) $media->product_id !== $productId) {
                $errors[] = $this->issue($line, 'media_ids', 'invalid_media', 'This media ID is not attached to the product.', $part);
                continue;
            }
            $ids[] = (int) $part;
        }

        return $ids;
    }

    /**
     * @param  list<array<string, mixed>>  $errors
     */
    private function money(string $value, int $line, string $field, bool $required, array &$errors): ?int
    {
        $value = trim($value);
        if ($value === '') {
            if ($required) {
                $errors[] = $this->issue($line, $field, 'required', 'Enter a price using digits and a decimal point.', '');
            }

            return null;
        }
        if (! preg_match('/^\d+(\.\d{1,2})?$/', $value)) {
            $errors[] = $this->issue($line, $field, 'invalid_price', 'Enter a non-negative price such as 1250.00.', $value);

            return null;
        }

        return Money::toMinor($value);
    }

    /**
     * @param  list<array<string, mixed>>  $errors
     */
    private function grams(string $value, int $line, array &$errors): ?int
    {
        $value = trim($value);
        if ($value === '') {
            return null;
        }
        if (! ctype_digit($value)) {
            $errors[] = $this->issue($line, 'weight_grams', 'invalid_weight', 'Enter weight as a whole number of grams.', $value);

            return null;
        }

        return (int) $value;
    }

    private function normalize(string $value): string
    {
        $value = trim($value);
        if (class_exists(Normalizer::class)) {
            $normalized = Normalizer::normalize($value, Normalizer::FORM_C);
            if (is_string($normalized)) {
                return $normalized;
            }
        }

        return $value;
    }

    private function key(string $value): string
    {
        return mb_strtolower($this->normalize($value));
    }

    /**
     * @return array{row: int, column: string, code: string, message: string, value: string, severity: string}
     */
    private function issue(int $row, string $column, string $code, string $message, string $value, string $severity = 'error'): array
    {
        return compact('row', 'column', 'code', 'message', 'value', 'severity');
    }

    private function assertOwner(CatalogBulkJob $job, User $actor): void
    {
        if ((int) $job->requested_by !== (int) $actor->id && $actor->staff_role !== StaffRole::Admin) {
            throw new DomainException('You can only open your own import jobs.', 403, 'forbidden_job');
        }
    }

    private function safeName(string $name): string
    {
        $base = basename(str_replace('\\', '/', $name));

        return mb_substr(preg_replace('/[^A-Za-z0-9._ -]/', '', $base) ?? 'import.csv', 0, 180);
    }

    private function deleteStored(?string $relative): void
    {
        if ($relative && ! str_contains($relative, '..')) {
            Storage::delete($relative);
        }
    }

    /**
     * @param  list<array<string, string>>  $rows
     * @return array{filename: string, content: string, format: string, encoding: string}
     */
    private function pack(string $name, array $rows, string $format): array
    {
        $xlsx = $format === 'xlsx';

        return [
            'filename' => $name.($xlsx ? '.xlsx' : '.csv'),
            'content' => $xlsx ? base64_encode(CatalogSpreadsheet::writeXlsx($rows)) : CatalogSpreadsheet::writeCsv($rows),
            'format' => $xlsx ? 'xlsx' : 'csv',
            'encoding' => $xlsx ? 'base64' : 'utf-8',
        ];
    }

    /**
     * @return array<string, string>
     */
    private function exportRow(Product $product, ?ProductVariant $variant): array
    {
        $attributes = [];
        foreach ($variant?->attributeValues ?? [] as $value) {
            $attributes[] = ($value->attribute?->name ?? '').'='.($value->option?->label ?? '');
        }

        return [
            'product_group' => 'product-'.$product->id,
            'product_name' => $product->name,
            'product_slug' => $product->slug,
            'brand' => (string) $product->brand?->name,
            'category' => (string) $product->category?->name,
            'summary' => (string) $product->summary,
            'description' => (string) $product->description,
            'status' => 'draft',
            'variant_sku' => (string) $variant?->sku,
            'variant_name' => (string) $variant?->name,
            'variant_attributes' => implode(';', $attributes),
            'price' => $variant ? Money::toMajor((int) $variant->price_amount_minor) : '',
            'compare_at_price' => $variant && $variant->compare_at_amount_minor !== null
                ? Money::toMajor((int) $variant->compare_at_amount_minor)
                : '',
            'weight_grams' => $variant?->weight_grams !== null ? (string) $variant->weight_grams : '',
            'media_ids' => '',
            'seo_title' => (string) $product->seo_title,
            'seo_description' => (string) $product->seo_description,
        ];
    }
}
