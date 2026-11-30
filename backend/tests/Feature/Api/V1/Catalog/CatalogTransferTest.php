<?php

namespace Tests\Feature\Api\V1\Catalog;

use App\Enums\ProductStatus;
use App\Enums\StaffRole;
use App\Models\Attribute;
use App\Models\AttributeOption;
use App\Models\Brand;
use App\Models\Category;
use App\Models\InventoryBalance;
use App\Models\Product;
use App\Models\ProductSearchDocument;
use App\Models\ProductVariant;
use App\Models\User;
use App\Services\Catalog\CatalogTransferService;
use App\Services\Catalog\ProductPublicationService;
use App\Support\Catalog\CatalogSpreadsheet;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;
use ZipArchive;

class CatalogTransferTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
    }

    public function test_support_staff_cannot_import_or_export(): void
    {
        $this->actingAs(User::factory()->staff(StaffRole::Support)->create());

        $this->post('/api/v1/staff/catalog/transfers/preview', [
            'mode' => 'create_only',
            'file' => $this->csvFile($this->row()),
        ])->assertForbidden();
        $this->postJson('/api/v1/staff/catalog/transfers/export', ['format' => 'csv'])->assertForbidden();
    }

    public function test_csv_preview_is_a_dry_run_and_execute_creates_a_draft(): void
    {
        $this->actingAsCatalogManager();
        [$brand, $category] = $this->taxonomy();
        $before = Product::query()->count();

        $preview = $this->post('/api/v1/staff/catalog/transfers/preview', [
            'mode' => 'create_only',
            'file' => $this->csvFile($this->row($brand, $category, [
                'product_name' => 'নমুনা ল্যাম্প',
                'variant_sku' => '00123',
                'summary' => 'Quoted, value',
            ])),
        ])->assertCreated()->json('data');

        $this->assertSame($before, Product::query()->count());
        $this->assertSame('ready', $preview['status']);
        $this->assertSame(0, InventoryBalance::query()->count());

        $done = $this->postJson("/api/v1/staff/catalog/transfers/{$preview['id']}/execute", [
            'confirm' => true,
        ])->assertOk()->json('data');

        $this->assertSame('completed', $done['status']);
        $product = Product::query()->where('name', 'নমুনা ল্যাম্প')->firstOrFail();
        $this->assertSame(ProductStatus::Draft, $product->status);
        $this->assertNull($product->published_at);
        $this->assertSame('00123', $product->variants()->value('sku'));
        $this->assertSame(125000, (int) $product->variants()->value('price_amount_minor'));
        $this->assertSame(0, InventoryBalance::query()->count());
        $this->assertSame(0, ProductSearchDocument::query()->where('product_id', $product->id)->count());
    }

    public function test_xlsx_round_trip_and_formula_cells_are_rejected(): void
    {
        $this->actingAsCatalogManager();
        [$brand, $category] = $this->taxonomy();
        $bytes = CatalogSpreadsheet::writeXlsx([$this->row($brand, $category, ['variant_sku' => 'XLSX-1'])]);

        $preview = $this->post('/api/v1/staff/catalog/transfers/preview', [
            'mode' => 'create_only',
            'file' => UploadedFile::fake()->createWithContent('products.xlsx', $bytes),
        ])->assertCreated()->json('data');
        $this->postJson("/api/v1/staff/catalog/transfers/{$preview['id']}/execute", ['confirm' => true])->assertOk();
        $this->assertNotNull(ProductVariant::query()->where('sku', 'XLSX-1')->first());

        $formula = $this->workbook([['A1', 'variant_sku', false], ['A2', '=1+1', true]]);
        $rejected = $this->post('/api/v1/staff/catalog/transfers/preview', [
            'mode' => 'create_only',
            'file' => UploadedFile::fake()->createWithContent('formula.xlsx', $formula),
        ])->assertCreated()->json('data');
        $this->assertSame('failed', $rejected['status']);
        $this->assertContains('formula_rejected', array_column($rejected['errors'], 'code'));
    }

    public function test_validation_reports_row_and_field_without_creating_products(): void
    {
        $this->actingAsCatalogManager();
        [$brand, $category] = $this->taxonomy();
        $color = Attribute::query()->create(['code' => 'color', 'name' => 'Color', 'type' => 'enum', 'is_variant_axis' => true, 'is_active' => true]);
        AttributeOption::query()->create(['attribute_id' => $color->id, 'value' => 'green', 'label' => 'Green']);

        $csv = CatalogSpreadsheet::writeCsv([
            $this->row($brand, $category, ['product_group' => 'BADPRICE', 'variant_sku' => 'DUP-1', 'price' => '-5']),
            $this->row($brand, $category, ['product_group' => 'BADPRICE', 'variant_sku' => 'DUP-1', 'price' => '10.00']),
            $this->row($brand, $category, ['product_group' => 'BADBRAND', 'variant_sku' => 'BRAND-1', 'brand' => 'Missing Brand']),
            $this->row($brand, $category, ['product_group' => 'DUPATTR', 'variant_sku' => 'DUP-2', 'variant_attributes' => 'Color=Green', 'status' => 'published', 'media_ids' => 'https://evil.example/a.jpg']),
            $this->row($brand, $category, ['product_group' => 'DUPATTR', 'variant_sku' => 'DUP-3', 'variant_attributes' => 'Color=Green']),
        ]);
        $preview = $this->post('/api/v1/staff/catalog/transfers/preview', [
            'mode' => 'create_only',
            'file' => UploadedFile::fake()->createWithContent('bad.csv', $csv),
        ])->assertCreated()->json('data');

        $codes = array_column($preview['errors'], 'code');
        $this->assertContains('invalid_price', $codes);
        $this->assertContains('duplicate_sku_in_file', $codes);
        $this->assertContains('unknown_brand', $codes);
        $this->assertContains('duplicate_combination', $codes);
        $this->assertContains('publication_not_allowed', $codes);
        $this->assertContains('remote_media_not_allowed', $codes);
        $this->assertSame(0, Product::query()->count());

        $report = $this->getJson("/api/v1/staff/catalog/transfers/{$preview['id']}/errors")->assertOk()->json('data.content');
        $this->assertStringContainsString('invalid_price', $report);
        $this->assertStringNotContainsString('Stack trace', $report);
    }

    public function test_update_requires_price_confirmation_and_retry_does_not_duplicate(): void
    {
        $this->actingAsCatalogManager();
        [$brand, $category] = $this->taxonomy();
        $created = $this->import($this->row($brand, $category, ['variant_sku' => 'UPD-1', 'price' => '10.00']));

        $changed = $this->post('/api/v1/staff/catalog/transfers/preview', [
            'mode' => 'update_existing',
            'file' => $this->csvFile($this->row($brand, $category, [
                'variant_sku' => 'UPD-1',
                'price' => '12.00',
                'product_name' => 'Updated lamp',
                'stock_quantity' => '40',
            ])),
        ])->assertCreated()->json('data');
        $this->assertGreaterThan(0, $changed['summary']['price_changes']);
        $this->postJson("/api/v1/staff/catalog/transfers/{$changed['id']}/execute", ['confirm' => true])->assertStatus(422);
        $this->assertSame(1000, (int) ProductVariant::query()->where('sku', 'UPD-1')->value('price_amount_minor'));

        $this->postJson("/api/v1/staff/catalog/transfers/{$changed['id']}/execute", [
            'confirm' => true,
            'acknowledge_price_changes' => true,
        ])->assertOk();
        $this->assertSame(1200, (int) ProductVariant::query()->where('sku', 'UPD-1')->value('price_amount_minor'));
        $this->assertSame('Updated lamp', Product::query()->findOrFail($created)->name);
        $this->assertSame(0, InventoryBalance::query()->count());

        $this->postJson("/api/v1/staff/catalog/transfers/{$changed['id']}/execute", [
            'confirm' => true,
            'acknowledge_price_changes' => true,
        ])->assertOk();
        $this->assertSame(1, Product::query()->count());
        $this->assertSame(1, ProductVariant::query()->count());
    }

    public function test_create_only_rejects_an_existing_sku_and_cancel_prevents_execution(): void
    {
        $this->actingAsCatalogManager();
        [$brand, $category] = $this->taxonomy();
        $this->import($this->row($brand, $category, ['variant_sku' => 'KEEP-1']));

        $blocked = $this->post('/api/v1/staff/catalog/transfers/preview', [
            'mode' => 'create_only',
            'file' => $this->csvFile($this->row($brand, $category, ['variant_sku' => 'KEEP-1', 'product_group' => 'OTHER'])),
        ])->assertCreated()->json('data');
        $this->assertSame('sku_exists', $blocked['errors'][0]['code']);

        $ready = $this->post('/api/v1/staff/catalog/transfers/preview', [
            'mode' => 'create_only',
            'file' => $this->csvFile($this->row($brand, $category, ['variant_sku' => 'KEEP-2', 'product_group' => 'NEW'])),
        ])->assertCreated()->json('data');
        $this->postJson("/api/v1/staff/catalog/transfers/{$ready['id']}/cancel")->assertOk()
            ->assertJsonPath('data.status', 'cancelled');
        $this->postJson("/api/v1/staff/catalog/transfers/{$ready['id']}/execute", ['confirm' => true])->assertOk()
            ->assertJsonPath('data.status', 'cancelled');
        $this->assertNull(ProductVariant::query()->where('sku', 'KEEP-2')->first());
    }

    public function test_a_partial_group_failure_keeps_the_successful_group(): void
    {
        $this->actingAsCatalogManager();
        [$brand, $category] = $this->taxonomy();
        $csv = CatalogSpreadsheet::writeCsv([
            $this->row($brand, $category, ['product_group' => 'OK', 'variant_sku' => 'PART-1']),
            $this->row($brand, $category, ['product_group' => 'BAD', 'variant_sku' => 'PART-2']),
        ]);
        $preview = $this->post('/api/v1/staff/catalog/transfers/preview', [
            'mode' => 'create_only',
            'file' => UploadedFile::fake()->createWithContent('partial.csv', $csv),
        ])->assertCreated()->json('data');

        $job = \App\Models\CatalogBulkJob::query()->where('job_uuid', $preview['id'])->firstOrFail();
        $payload = $job->payload;
        $payload['groups'][1]['product']['brand_id'] = 999999;
        $job->forceFill(['payload' => $payload])->save();

        $done = $this->postJson("/api/v1/staff/catalog/transfers/{$preview['id']}/execute", ['confirm' => true])->assertOk()->json('data');
        $this->assertSame('completed', $done['status']);
        $this->assertSame(1, $done['failed']);
        $this->assertNotNull(ProductVariant::query()->where('sku', 'PART-1')->first());
        $this->assertNull(ProductVariant::query()->where('sku', 'PART-2')->first());
    }

    public function test_export_preserves_sku_text_and_reimport_does_not_duplicate(): void
    {
        $this->actingAsCatalogManager();
        [$brand, $category] = $this->taxonomy();
        $this->import($this->row($brand, $category, ['variant_sku' => '00123', 'product_name' => 'Round trip']));

        $csv = $this->postJson('/api/v1/staff/catalog/transfers/export', ['format' => 'csv'])->assertOk()->json('data.content');
        $this->assertStringContainsString('00123', $csv);
        $this->assertStringNotContainsString('cost_amount', $csv);

        $again = $this->post('/api/v1/staff/catalog/transfers/preview', [
            'mode' => 'upsert',
            'file' => UploadedFile::fake()->createWithContent('round.csv', $csv),
        ])->assertCreated()->json('data');
        $this->postJson("/api/v1/staff/catalog/transfers/{$again['id']}/execute", ['confirm' => true])->assertOk();
        $this->assertSame(1, Product::query()->count());
        $this->assertSame(1, ProductVariant::query()->where('sku', '00123')->count());

        $xlsx = $this->postJson('/api/v1/staff/catalog/transfers/export', ['format' => 'xlsx'])->assertOk()->json('data');
        $parsed = CatalogSpreadsheet::read($this->binaryTemp($xlsx['content']), 'xlsx');
        $this->assertSame('00123', $parsed['rows'][0]['cells']['variant_sku']);
    }

    public function test_jobs_are_private_and_bad_files_are_rejected(): void
    {
        $owner = $this->actingAsCatalogManager();
        [$brand, $category] = $this->taxonomy();
        $preview = $this->post('/api/v1/staff/catalog/transfers/preview', [
            'mode' => 'create_only',
            'file' => $this->csvFile($this->row($brand, $category)),
        ])->assertCreated()->json('data');

        $this->actingAs(User::factory()->staff(StaffRole::Manager)->create());
        $this->getJson("/api/v1/staff/catalog/transfers/{$preview['id']}")->assertForbidden();

        $this->actingAs($owner);
        $this->getJson('/api/v1/staff/catalog/transfers/history')->assertOk()->assertJsonCount(1, 'data');
        $this->post('/api/v1/staff/catalog/transfers/preview', [
            'mode' => 'create_only',
            'file' => UploadedFile::fake()->create('huge.csv', 3000),
        ])->assertStatus(422);
        $this->post('/api/v1/staff/catalog/transfers/preview', [
            'mode' => 'create_only',
            'file' => UploadedFile::fake()->createWithContent('broken.xlsx', 'not-a-workbook'),
        ])->assertStatus(422);
        $this->post('/api/v1/staff/catalog/transfers/preview', [
            'mode' => 'create_only',
            'file' => UploadedFile::fake()->createWithContent('notes.txt', 'hello'),
        ])->assertStatus(422);
    }

    public function test_published_import_is_searchable_on_the_storefront_api(): void
    {
        $actor = $this->actingAsCatalogManager();
        [$brand, $category] = $this->taxonomy();
        $id = $this->import($this->row($brand, $category, [
            'product_name' => 'Capstone Transfer Lamp',
            'variant_sku' => 'CAP-1',
        ]));
        $this->assertSame(0, ProductSearchDocument::query()->where('product_id', $id)->count());

        app(ProductPublicationService::class)->transition(Product::query()->findOrFail($id), ProductStatus::Published, $actor);
        $this->assertSame(1, ProductSearchDocument::query()->where('product_id', $id)->count());

        $this->getJson('/api/v1/catalog/products?q=Capstone%20Transfer%20Lamp')
            ->assertOk()
            ->assertJsonPath('meta.total', 1);
    }

    public function test_column_mapping_and_numeric_excel_skus(): void
    {
        $this->actingAsCatalogManager();
        [$brand, $category] = $this->taxonomy();
        $row = $this->row($brand, $category, ['variant_sku' => 'MAP-1']);
        $headers = array_map(fn ($header) => $header === 'product_name' ? 'title' : $header, CatalogSpreadsheet::HEADERS);
        $handle = fopen('php://temp', 'r+');
        fputcsv($handle, $headers);
        fputcsv($handle, array_map(fn ($header) => $row[$header] ?? '', CatalogSpreadsheet::HEADERS));
        rewind($handle);
        $csv = stream_get_contents($handle);
        fclose($handle);

        $preview = $this->post('/api/v1/staff/catalog/transfers/preview', [
            'mode' => 'create_only',
            'column_map' => ['title' => 'product_name'],
            'file' => UploadedFile::fake()->createWithContent('mapped.csv', $csv),
        ])->assertCreated()->json('data');
        $this->assertSame('ready', $preview['status']);

        $sheet = $this->workbook([
            ['A1', 'product_group'], ['B1', 'product_name'], ['C1', 'brand'], ['D1', 'category'], ['E1', 'variant_sku'], ['F1', 'price'],
            ['A2', 'N1'], ['B2', 'Numeric sku'], ['C2', $brand->name], ['D2', $category->name], ['E2', '00123', 'number'], ['F2', '10.00'],
        ]);
        $numeric = $this->post('/api/v1/staff/catalog/transfers/preview', [
            'mode' => 'create_only',
            'file' => UploadedFile::fake()->createWithContent('numeric.xlsx', $sheet),
        ])->assertCreated()->json('data');
        $this->assertContains('sku_must_be_text', array_column($numeric['errors'], 'code'));
    }

    public function test_validation_duration_for_synthetic_files_stays_bounded(): void
    {
        $this->actingAsCatalogManager();
        [$brand, $category] = $this->taxonomy();
        foreach ([50, 200, 500, 1000] as $size) {
            $rows = [];
            for ($i = 1; $i <= $size; $i++) {
                $rows[] = $this->row($brand, $category, [
                    'product_group' => 'G'.$i,
                    'variant_sku' => 'PERF-'.$size.'-'.$i,
                    'product_name' => 'Perf '.$i,
                ]);
            }
            $started = hrtime(true);
            $preview = $this->post('/api/v1/staff/catalog/transfers/preview', [
                'mode' => 'create_only',
                'file' => UploadedFile::fake()->createWithContent("perf-{$size}.csv", CatalogSpreadsheet::writeCsv($rows)),
            ])->assertCreated()->json('data');
            $ms = (hrtime(true) - $started) / 1_000_000;
            $this->assertSame('ready', $preview['status']);
            $this->assertSame($size, $preview['summary']['products_to_create']);
            fwrite(STDERR, sprintf("CAT2_PREVIEW size=%d ms=%.2f\n", $size, $ms));
        }
        $this->assertSame(0, Product::query()->count());
    }

    public function test_oversized_and_unreadable_workbooks_do_not_expose_internals(): void
    {
        $this->actingAsCatalogManager();

        $oversized = $this->post('/api/v1/staff/catalog/transfers/preview', [
            'mode' => 'create_only',
            'file' => UploadedFile::fake()->create('oversized.csv', 3000, 'text/csv'),
        ]);
        $oversized->assertStatus(422);
        $this->assertStringNotContainsString('Stack trace', $oversized->getContent());

        $broken = $this->post('/api/v1/staff/catalog/transfers/preview', [
            'mode' => 'create_only',
            'file' => UploadedFile::fake()->createWithContent('broken.xlsx', 'this is not a workbook'),
        ]);
        $broken->assertStatus(422)->assertJsonPath('code', 'unreadable_file');
        $this->assertStringNotContainsString('Stack trace', $broken->getContent());
        $this->assertStringNotContainsString('ZipArchive', $broken->getContent());
    }

    private function actingAsCatalogManager(): User
    {
        $user = User::factory()->staff(StaffRole::Manager)->create();
        $this->actingAs($user);

        return $user;
    }

    /**
     * @return array{0: Brand, 1: Category}
     */
    private function taxonomy(): array
    {
        return [Brand::factory()->create(['name' => 'Northwind']), Category::factory()->create(['name' => 'Lamps'])];
    }

    /**
     * @param  array<string, string>  $overrides
     * @return array<string, string>
     */
    private function row(?Brand $brand = null, ?Category $category = null, array $overrides = []): array
    {
        return array_merge([
            'product_group' => 'LAMP-1',
            'product_name' => 'Sample lamp',
            'product_slug' => 'sample-lamp',
            'brand' => $brand?->name ?? 'Northwind',
            'category' => $category?->name ?? 'Lamps',
            'summary' => 'A sample',
            'description' => 'Plain text',
            'status' => 'draft',
            'variant_sku' => 'LAMP-1-A',
            'variant_name' => 'Default',
            'variant_attributes' => '',
            'price' => '1250.00',
            'compare_at_price' => '1500.00',
            'weight_grams' => '800',
            'media_ids' => '',
            'seo_title' => 'Sample',
            'seo_description' => 'Sample description',
        ], $overrides);
    }

    /**
     * @param  array<string, string>  $row
     */
    private function csvFile(array $row): UploadedFile
    {
        return UploadedFile::fake()->createWithContent('products.csv', CatalogSpreadsheet::writeCsv([$row]));
    }

    /**
     * @param  array<string, string>  $row
     */
    private function import(array $row): int
    {
        $preview = $this->post('/api/v1/staff/catalog/transfers/preview', [
            'mode' => 'create_only',
            'file' => $this->csvFile($row),
        ])->assertCreated()->json('data');
        $this->postJson("/api/v1/staff/catalog/transfers/{$preview['id']}/execute", ['confirm' => true])->assertOk();

        return (int) ProductVariant::query()->where('sku', strtoupper($row['variant_sku']))->value('product_id');
    }

    /**
     * @param  list<array{0: string, 1: string, 2?: string|bool}>  $cells
     */
    private function workbook(array $cells): string
    {
        $xml = ['<?xml version="1.0" encoding="UTF-8"?>', '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="1">'];
        $byRow = [];
        foreach ($cells as $cell) {
            $row = (int) substr($cell[0], 1);
            $byRow[$row][] = $cell;
        }
        $sheet = '<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>';
        foreach ($byRow as $row => $items) {
            $sheet .= '<row r="'.$row.'">';
            foreach ($items as $item) {
                if (($item[2] ?? false) === true) {
                    $sheet .= '<c r="'.$item[0].'"><f>'.htmlspecialchars((string) $item[1], ENT_XML1).'</f><v>0</v></c>';
                } elseif (($item[2] ?? '') === 'number') {
                    $sheet .= '<c r="'.$item[0].'"><v>'.htmlspecialchars((string) $item[1], ENT_XML1).'</v></c>';
                } else {
                    $sheet .= '<c r="'.$item[0].'" t="inlineStr"><is><t>'.htmlspecialchars((string) $item[1], ENT_XML1).'</t></is></c>';
                }
            }
            $sheet .= '</row>';
        }
        $sheet .= '</sheetData></worksheet>';
        $tmp = tempnam(sys_get_temp_dir(), 'cat2');
        $zip = new ZipArchive;
        $zip->open($tmp, ZipArchive::OVERWRITE);
        $zip->addFromString('[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>');
        $zip->addFromString('_rels/.rels', '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
        $zip->addFromString('xl/workbook.xml', '<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Products" sheetId="1" r:id="rId1"/></sheets></workbook>');
        $zip->addFromString('xl/_rels/workbook.xml.rels', '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>');
        $zip->addFromString('xl/worksheets/sheet1.xml', $sheet);
        $zip->close();
        $bytes = (string) file_get_contents($tmp);
        @unlink($tmp);

        return $bytes;
    }

    private function binaryTemp(string $base64): string
    {
        $path = tempnam(sys_get_temp_dir(), 'cat2x');
        file_put_contents($path, base64_decode($base64));

        return $path;
    }
}
