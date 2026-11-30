<?php

namespace Tests\Feature\Api\V1\Catalog;

use App\Enums\ProductStatus;
use App\Enums\StaffRole;
use App\Models\Attribute;
use App\Models\AttributeOption;
use App\Models\AuditEvent;
use App\Models\Brand;
use App\Models\Category;
use App\Models\InventoryBalance;
use App\Models\Product;
use App\Models\ProductMedia;
use App\Models\ProductSearchDocument;
use App\Models\ProductVariant;
use App\Models\User;
use App\Services\Catalog\BulkProductUpdateService;
use App\Services\Catalog\ProductPublicationService;
use App\Support\Catalog\CatalogSpreadsheet;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use PHPUnit\Framework\Attributes\Group;
use Tests\TestCase;

class Cat21AcceptanceTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
        if (config('database.default') === 'mysql') {
            $name = (string) config('database.connections.mysql.database');
            if ($name !== 'shopmind_cat21') {
                $this->fail('Refusing to run CAT-2.1 against database ['.$name.'].');
            }
        }
    }

    #[Group('cat21-functional')]
    public function test_two_variants_import_once_and_repeat_without_duplicates(): void
    {
        $actor = $this->actingAsCatalogManager();
        [$brand, $category] = $this->taxonomy();
        $this->shirtAxes();

        $preview = $this->post('/api/v1/staff/catalog/transfers/preview', [
            'mode' => 'create_only',
            'file' => UploadedFile::fake()->createWithContent('shirt.csv', CatalogSpreadsheet::writeCsv($this->shirtRows($brand, $category))),
        ])->assertCreated()->json('data');

        $this->assertSame('ready', $preview['status']);
        $this->assertSame(0, Product::query()->count());
        $this->assertSame(1, $preview['summary']['products_to_create']);
        $this->assertSame(2, $preview['summary']['variants_to_create']);

        $done = $this->postJson("/api/v1/staff/catalog/transfers/{$preview['id']}/execute", [
            'confirm' => true,
        ])->assertOk()->json('data');

        $this->assertSame('completed', $done['status']);
        $this->assertSame(1, Product::query()->count());
        $product = Product::query()->where('name', 'CAT21 Test Cotton Shirt')->firstOrFail();
        $this->assertSame(ProductStatus::Draft, $product->status);
        $this->assertNull($product->published_at);
        $this->assertSame($brand->id, $product->brand_id);
        $this->assertSame($category->id, $product->category_id);
        $this->assertSame(2, $product->variants()->count());
        $this->assertSame(0, InventoryBalance::query()->count());
        $this->assertSame(0, ProductSearchDocument::query()->where('product_id', $product->id)->count());

        $medium = ProductVariant::query()->where('sku', 'CAT21-SHIRT-BLACK-M')->firstOrFail();
        $large = ProductVariant::query()->where('sku', 'CAT21-SHIRT-BLACK-L')->firstOrFail();
        $this->assertSame($product->id, $medium->product_id);
        $this->assertSame($product->id, $large->product_id);
        $this->assertSame(180000, (int) $medium->price_amount_minor);
        $this->assertSame(185000, (int) $large->price_amount_minor);
        $this->assertEqualsCanonicalizing(['Black', 'M'], $this->labels($medium));
        $this->assertEqualsCanonicalizing(['Black', 'L'], $this->labels($large));

        $this->postJson("/api/v1/staff/catalog/transfers/{$preview['id']}/execute", ['confirm' => true])->assertOk();
        $this->assertSame(1, Product::query()->count());
        $this->assertSame(2, ProductVariant::query()->count());

        $again = $this->post('/api/v1/staff/catalog/transfers/preview', [
            'mode' => 'upsert',
            'file' => UploadedFile::fake()->createWithContent('shirt-again.csv', CatalogSpreadsheet::writeCsv($this->shirtRows($brand, $category))),
        ])->assertCreated()->json('data');
        $this->postJson("/api/v1/staff/catalog/transfers/{$again['id']}/execute", ['confirm' => true])->assertOk();
        $this->assertSame(1, Product::query()->count());
        $this->assertSame(2, ProductVariant::query()->where('product_id', $product->id)->count());

        $conflict = $this->post('/api/v1/staff/catalog/transfers/preview', [
            'mode' => 'create_only',
            'file' => UploadedFile::fake()->createWithContent('conflict.csv', CatalogSpreadsheet::writeCsv([
                $this->shirtRows($brand, $category)[0],
                array_merge($this->shirtRows($brand, $category)[1], [
                    'variant_sku' => 'CAT21-SHIRT-BLACK-XL',
                    'variant_attributes' => 'Color=Black;Size=M',
                ]),
            ])),
        ])->assertCreated()->json('data');
        $this->assertContains('duplicate_combination', array_column($conflict['errors'], 'code'));
        $this->assertContains('sku_exists', array_column($conflict['errors'], 'code'));
        $this->assertSame(2, ProductVariant::query()->count());

        app(ProductPublicationService::class)->transition($product->fresh(), ProductStatus::Published, $actor);
        $this->assertSame(1, ProductSearchDocument::query()->where('product_id', $product->id)->count());
        $this->getJson('/api/v1/catalog/products?q=CAT21%20Test%20Cotton%20Shirt')->assertOk()->assertJsonPath('meta.total', 1);
        $this->getJson('/api/v1/catalog/search/suggestions?q=CAT21')->assertOk();
    }

    #[Group('cat21-functional')]
    public function test_bulk_category_and_brand_updates_leave_price_stock_and_status(): void
    {
        $this->actingAsCatalogManager();
        $brand = Brand::factory()->create(['name' => 'Old Brand']);
        $category = Category::factory()->create(['name' => 'Old Category']);
        $nextBrand = Brand::factory()->create(['name' => 'CAT21 Harbor']);
        $nextCategory = Category::factory()->create(['name' => 'CAT21 Shirts']);
        $product = Product::factory()->draft()->create([
            'name' => 'CAT21 Bulk Tee',
            'brand_id' => $brand->id,
            'category_id' => $category->id,
        ]);
        $variant = ProductVariant::factory()->create([
            'product_id' => $product->id,
            'sku' => 'CAT21-BULK-1',
            'price_amount_minor' => 99000,
        ]);
        $price = (int) $variant->price_amount_minor;
        $status = $product->status;

        $support = User::factory()->staff(StaffRole::Support)->create();
        $this->actingAs($support);
        $this->postJson('/api/v1/staff/catalog/products/bulk', [
            'idempotency_key' => 'cat21-denied',
            'updates' => [['id' => $product->id, 'fields' => ['brand_id' => $nextBrand->id]]],
        ])->assertForbidden();

        $owner = $this->actingAsCatalogManager();
        $this->postJson('/api/v1/staff/catalog/products/bulk', [
            'idempotency_key' => 'cat21-bad-category',
            'updates' => [['id' => $product->id, 'fields' => ['category_id' => 999999]]],
        ])->assertStatus(422);
        $this->postJson('/api/v1/staff/catalog/products/bulk', [
            'idempotency_key' => 'cat21-bad-brand',
            'updates' => [['id' => $product->id, 'fields' => ['brand_id' => 999999]]],
        ])->assertStatus(422);
        $this->assertSame($category->id, $product->fresh()->category_id);
        $this->assertSame($brand->id, $product->fresh()->brand_id);

        $ok = $this->postJson('/api/v1/staff/catalog/products/bulk', [
            'idempotency_key' => 'cat21-move',
            'updates' => [[
                'id' => $product->id,
                'fields' => ['category_id' => $nextCategory->id, 'brand_id' => $nextBrand->id],
            ]],
        ])->assertStatus(202)->json('data');
        $this->assertSame('completed', $ok['status']);
        $fresh = $product->fresh();
        $this->assertSame($nextCategory->id, $fresh->category_id);
        $this->assertSame($nextBrand->id, $fresh->brand_id);
        $this->assertSame($status, $fresh->status);
        $this->assertSame($price, (int) $variant->fresh()->price_amount_minor);
        $this->assertSame('CAT21-BULK-1', $variant->fresh()->sku);
        $this->assertSame(0, InventoryBalance::query()->count());
        $this->assertGreaterThan(0, AuditEvent::query()->where('action', 'catalog.product.bulk_updated')->count());

        $other = User::factory()->staff(StaffRole::Manager)->create();
        $this->actingAs($other);
        $this->getJson('/api/v1/staff/catalog/products/bulk/'.$ok['job_uuid'])->assertForbidden();
        $admin = User::factory()->staff(StaffRole::Admin)->create();
        $this->actingAs($admin);
        $this->getJson('/api/v1/staff/catalog/products/bulk/'.$ok['job_uuid'])->assertOk();

        $this->actingAs($owner);
        app(ProductPublicationService::class)->transition($product->fresh(), ProductStatus::Published, $owner);
        $moved = Category::factory()->create(['name' => 'CAT21 Indexed']);
        $this->postJson('/api/v1/staff/catalog/products/bulk', [
            'idempotency_key' => 'cat21-index',
            'updates' => [['id' => $product->id, 'fields' => ['category_id' => $moved->id]]],
        ])->assertStatus(202);
        $this->assertSame($moved->id, $product->fresh()->category_id);
        $document = ProductSearchDocument::query()->where('product_id', $product->id)->firstOrFail();
        $this->assertStringContainsString('cat21 indexed', $document->searchable_text);

        $second = Product::factory()->draft()->create(['name' => 'CAT21 Partial']);
        Queue::fake();
        $queued = $this->postJson('/api/v1/staff/catalog/products/bulk', [
            'idempotency_key' => 'cat21-partial',
            'updates' => [
                ['id' => $product->id, 'fields' => ['summary' => 'Kept']],
                ['id' => $second->id, 'fields' => ['summary' => 'Gone']],
            ],
        ])->assertStatus(202)->json('data');
        $second->delete();
        $job = \App\Models\CatalogBulkJob::query()->where('job_uuid', $queued['job_uuid'])->firstOrFail();
        app(BulkProductUpdateService::class)->process($job->fresh());
        $this->assertSame('Kept', $product->fresh()->summary);
        $this->assertSame(1, $job->fresh()->failed);
        $this->assertSame($price, (int) $variant->fresh()->price_amount_minor);
    }

    #[Group('cat21-functional')]
    public function test_database_queue_worker_persists_completion_and_survives_replay(): void
    {
        $this->actingAsCatalogManager();
        [$brand, $category] = $this->taxonomy();
        config(['queue.default' => 'database']);

        $preview = $this->post('/api/v1/staff/catalog/transfers/preview', [
            'mode' => 'create_only',
            'file' => UploadedFile::fake()->createWithContent('queued.csv', CatalogSpreadsheet::writeCsv([
                array_merge($this->shirtRows($brand, $category)[0], ['variant_attributes' => '']),
            ])),
        ])->assertCreated()->json('data');
        $this->postJson("/api/v1/staff/catalog/transfers/{$preview['id']}/execute", ['confirm' => true])->assertOk()
            ->assertJsonPath('data.status', 'pending');
        $this->assertSame(1, DB::table('jobs')->count());
        $this->assertSame(0, Product::query()->count());
        $this->assertNotNull($preview['id']);

        $exit = Artisan::call('queue:work', ['--stop-when-empty' => true, '--max-jobs' => 20]);
        fwrite(STDERR, 'CAT21_WORKER exit='.$exit.' connection='.config('queue.default').' database='.config('database.connections.'.config('database.default').'.database').PHP_EOL);
        $this->assertSame(0, $exit);
        $this->assertSame(0, DB::table('jobs')->count());
        $shown = $this->getJson("/api/v1/staff/catalog/transfers/{$preview['id']}")->assertOk()->json('data');
        $this->assertSame('completed', $shown['status']);
        $this->assertSame(1, Product::query()->where('name', 'CAT21 Test Cotton Shirt')->count());

        $again = Artisan::call('queue:work', ['--once' => true, '--stop-when-empty' => true]);
        $this->assertSame(0, $again);
        $this->assertSame(1, ProductVariant::query()->where('sku', 'CAT21-SHIRT-BLACK-M')->count());

        $history = $this->getJson('/api/v1/staff/catalog/transfers/history')->assertOk()->json('data');
        $this->assertSame('completed', collect($history)->firstWhere('id', $preview['id'])['status']);
    }

    #[Group('cat21-functional')]
    public function test_cancelled_and_failed_queue_jobs_do_not_create_products(): void
    {
        $this->actingAsCatalogManager();
        [$brand, $category] = $this->taxonomy();
        config(['queue.default' => 'database']);

        $ready = $this->post('/api/v1/staff/catalog/transfers/preview', [
            'mode' => 'create_only',
            'file' => UploadedFile::fake()->createWithContent('cancel.csv', CatalogSpreadsheet::writeCsv([
                array_merge($this->shirtRows($brand, $category)[0], [
                    'variant_sku' => 'CAT21-CANCEL',
                    'product_group' => 'CANCEL',
                    'variant_attributes' => '',
                ]),
            ])),
        ])->assertCreated()->json('data');
        $this->postJson("/api/v1/staff/catalog/transfers/{$ready['id']}/execute", ['confirm' => true])->assertOk();
        $this->postJson("/api/v1/staff/catalog/transfers/{$ready['id']}/cancel")->assertOk();
        $this->assertSame(0, Artisan::call('queue:work', ['--once' => true, '--stop-when-empty' => true]));
        $this->assertNull(ProductVariant::query()->where('sku', 'CAT21-CANCEL')->first());

        $bad = $this->post('/api/v1/staff/catalog/transfers/preview', [
            'mode' => 'create_only',
            'file' => UploadedFile::fake()->createWithContent('fail.csv', CatalogSpreadsheet::writeCsv([
                array_merge($this->shirtRows($brand, $category)[0], [
                    'variant_sku' => 'CAT21-FAIL',
                    'product_group' => 'FAIL',
                    'variant_attributes' => '',
                ]),
            ])),
        ])->assertCreated()->json('data');
        $brand->forceDelete();
        $this->postJson("/api/v1/staff/catalog/transfers/{$bad['id']}/execute", ['confirm' => true])->assertOk();
        $this->assertSame(0, Artisan::call('queue:work', ['--once' => true, '--stop-when-empty' => true]));
        $failed = $this->getJson("/api/v1/staff/catalog/transfers/{$bad['id']}")->assertOk()->json('data');
        $this->assertSame('failed', $failed['status']);
        $this->assertNull(ProductVariant::query()->where('sku', 'CAT21-FAIL')->first());
    }

    #[Group('cat21-functional')]
    public function test_partial_queue_progress_can_resume_without_duplicating_the_first_variant(): void
    {
        $this->actingAsCatalogManager();
        [$brand, $category] = $this->taxonomy();
        config(['queue.default' => 'database']);
        $first = array_merge($this->shirtRows($brand, $category)[0], [
            'product_group' => 'RESUME-A',
            'variant_sku' => 'CAT21-RESUME-A',
            'variant_attributes' => '',
        ]);
        $second = array_merge($first, [
            'product_group' => 'RESUME-B',
            'variant_sku' => 'CAT21-RESUME-B',
            'product_name' => 'CAT21 Resume Second',
            'product_slug' => 'cat21-resume-second',
        ]);

        $preview = $this->post('/api/v1/staff/catalog/transfers/preview', [
            'mode' => 'create_only',
            'file' => UploadedFile::fake()->createWithContent('resume.csv', CatalogSpreadsheet::writeCsv([$first, $second])),
        ])->assertCreated()->json('data');
        $this->postJson("/api/v1/staff/catalog/transfers/{$preview['id']}/execute", ['confirm' => true])->assertOk();

        $job = \App\Models\CatalogBulkJob::query()->where('job_uuid', $preview['id'])->firstOrFail();
        $payload = $job->payload;
        $held = $payload['groups'][1];
        $payload['groups'] = [$payload['groups'][0]];
        $job->forceFill(['payload' => $payload])->save();
        $this->assertSame(0, Artisan::call('queue:work', ['--once' => true, '--stop-when-empty' => true]));
        $this->assertNotNull(ProductVariant::query()->where('sku', 'CAT21-RESUME-A')->first());
        $this->assertNull(ProductVariant::query()->where('sku', 'CAT21-RESUME-B')->first());

        $resume = $job->fresh();
        $payload = $resume->payload;
        $payload['phase'] = 'queued';
        $payload['groups'] = [$payload['groups'][0], $held];
        $resume->forceFill(['status' => 'pending', 'payload' => $payload])->save();
        app(\App\Services\Catalog\CatalogTransferService::class)->process($resume->fresh());
        $this->assertSame(1, ProductVariant::query()->where('sku', 'CAT21-RESUME-A')->count());
        $this->assertSame(1, ProductVariant::query()->where('sku', 'CAT21-RESUME-B')->count());
    }

    #[Group('cat21-functional')]
    public function test_media_references_are_checked_and_existing_images_stay(): void
    {
        $this->actingAsCatalogManager();
        [$brand, $category] = $this->taxonomy();
        $product = Product::factory()->draft()->create([
            'brand_id' => $brand->id,
            'category_id' => $category->id,
            'name' => 'CAT21 Media Tee',
        ]);
        ProductVariant::factory()->create(['product_id' => $product->id, 'sku' => 'CAT21-MEDIA', 'price_amount_minor' => 10000]);
        $media = ProductMedia::query()->create([
            'product_id' => $product->id,
            'path' => 'catalog/cat21-local.jpg',
            'kind' => 'image',
            'is_primary' => true,
            'sort_order' => 0,
        ]);
        $other = Product::factory()->draft()->create();
        $foreign = ProductMedia::query()->create([
            'product_id' => $other->id,
            'path' => 'catalog/other.jpg',
            'kind' => 'image',
            'is_primary' => true,
            'sort_order' => 0,
        ]);

        $row = $this->shirtRows($brand, $category)[0];
        $row['product_group'] = 'MEDIA';
        $row['product_name'] = 'CAT21 Media Tee';
        $row['variant_sku'] = 'CAT21-MEDIA';
        $row['variant_attributes'] = '';
        $row['price'] = '100.00';
        $row['compare_at_price'] = '';
        $row['media_ids'] = (string) $media->id;

        $valid = $this->post('/api/v1/staff/catalog/transfers/preview', [
            'mode' => 'update_existing',
            'file' => UploadedFile::fake()->createWithContent('media.csv', CatalogSpreadsheet::writeCsv([$row])),
        ])->assertCreated()->json('data');
        $this->assertSame('ready', $valid['status']);
        $this->postJson("/api/v1/staff/catalog/transfers/{$valid['id']}/execute", ['confirm' => true])->assertOk();
        $this->assertSame(1, ProductMedia::query()->where('product_id', $product->id)->count());
        $this->assertTrue((bool) $media->fresh()->is_primary);
        $this->assertSame('catalog/cat21-local.jpg', $media->fresh()->path);

        $row['media_ids'] = $media->id.'|'.$media->id;
        $duplicate = $this->post('/api/v1/staff/catalog/transfers/preview', [
            'mode' => 'update_existing',
            'file' => UploadedFile::fake()->createWithContent('media-dup.csv', CatalogSpreadsheet::writeCsv([$row])),
        ])->assertCreated()->json('data');
        $this->assertContains('duplicate_media', array_column($duplicate['errors'], 'code'));

        $row['media_ids'] = (string) $foreign->id;
        $foreignPreview = $this->post('/api/v1/staff/catalog/transfers/preview', [
            'mode' => 'update_existing',
            'file' => UploadedFile::fake()->createWithContent('media-foreign.csv', CatalogSpreadsheet::writeCsv([$row])),
        ])->assertCreated()->json('data');
        $this->assertContains('invalid_media', array_column($foreignPreview['errors'], 'code'));

        $row['media_ids'] = '../'.$media->id;
        $traversal = $this->post('/api/v1/staff/catalog/transfers/preview', [
            'mode' => 'update_existing',
            'file' => UploadedFile::fake()->createWithContent('media-path.csv', CatalogSpreadsheet::writeCsv([$row])),
        ])->assertCreated()->json('data');
        $this->assertContains('invalid_media', array_column($traversal['errors'], 'code'));
        $this->assertSame(1, ProductMedia::query()->where('product_id', $product->id)->count());
    }

    #[Group('cat21-functional')]
    public function test_formula_numeric_sku_and_cross_user_history_stay_blocked(): void
    {
        $owner = $this->actingAsCatalogManager();
        [$brand, $category] = $this->taxonomy();
        $handle = fopen('php://temp', 'r+');
        fputcsv($handle, CatalogSpreadsheet::HEADERS);
        $cells = array_merge($this->shirtRows($brand, $category)[0], ['summary' => '=1+1', 'variant_attributes' => '']);
        fputcsv($handle, array_map(fn ($header) => $cells[$header] ?? '', CatalogSpreadsheet::HEADERS));
        rewind($handle);
        $raw = stream_get_contents($handle);
        fclose($handle);
        $preview = $this->post('/api/v1/staff/catalog/transfers/preview', [
            'mode' => 'create_only',
            'file' => UploadedFile::fake()->createWithContent('formula.csv', $raw),
        ])->assertCreated()->json('data');
        $this->assertContains('formula_rejected', array_column($preview['errors'], 'code'));
        $report = $this->getJson("/api/v1/staff/catalog/transfers/{$preview['id']}/errors")->json('data.content');
        $this->assertStringContainsString('formula_rejected', $report);
        $this->assertStringNotContainsString('=1+1', $report);
        $this->assertStringNotContainsString('Stack trace', $report);

        $this->actingAs(User::factory()->staff(StaffRole::Manager)->create());
        $this->getJson("/api/v1/staff/catalog/transfers/{$preview['id']}")->assertForbidden();
        $this->postJson('/api/v1/staff/catalog/transfers/export', ['format' => 'csv'])->assertOk();
        $this->actingAs(User::factory()->staff(StaffRole::Support)->create());
        $this->postJson('/api/v1/staff/catalog/transfers/export', ['format' => 'csv'])->assertForbidden();
        $this->actingAs($owner);
        $this->post('/api/v1/staff/catalog/transfers/preview', [
            'mode' => 'create_only',
            'file' => UploadedFile::fake()->createWithContent('../secret.csv', "product_group\n"),
        ])->assertCreated();
        foreach (Storage::allFiles('catalog-imports') as $path) {
            $this->assertStringNotContainsString('..', $path);
        }
    }

    public function test_isolated_mysql_import_scale(): void
    {
        if (config('database.default') !== 'mysql') {
            $this->markTestSkipped('MySQL scale runs only with phpunit.cat21.xml against shopmind_cat21.');
        }
        $this->actingAsCatalogManager();
        [$brand, $category] = $this->taxonomy();
        $version = DB::selectOne('select version() as version')->version ?? 'unknown';
        fwrite(STDERR, 'CAT21_MYSQL version='.$version.' database='.config('database.connections.mysql.database').PHP_EOL);

        $samples = [];
        foreach ([50, 200, 500, 1000] as $size) {
            $repeats = $size === 50 ? 3 : 1;
            for ($run = 1; $run <= $repeats; $run++) {
                $rows = [];
                for ($i = 1; $i <= $size; $i++) {
                    $rows[] = [
                        'product_group' => 'S'.$size.'R'.$run.'-'.$i,
                        'product_name' => 'CAT21 Scale '.$size.' '.$run.' '.$i,
                        'product_slug' => 'cat21-scale-'.$size.'-'.$run.'-'.$i,
                        'brand' => $brand->name,
                        'category' => $category->name,
                        'summary' => 'Scale row',
                        'description' => 'Scale row',
                        'status' => 'draft',
                        'variant_sku' => 'CAT21-S-'.$size.'-'.$run.'-'.$i,
                        'variant_name' => 'Default',
                        'variant_attributes' => '',
                        'price' => '100.00',
                        'compare_at_price' => '',
                        'weight_grams' => '',
                        'media_ids' => '',
                        'seo_title' => '',
                        'seo_description' => '',
                    ];
                    if ($i % 2 === 0) {
                        $rows[] = array_merge($rows[array_key_last($rows)], [
                            'variant_sku' => 'CAT21-S-'.$size.'-'.$run.'-'.$i.'B',
                            'variant_name' => 'Alt',
                            'price' => '110.00',
                        ]);
                    }
                }
                $started = hrtime(true);
                $memory = memory_get_usage(true);
                if ($size === 50 && $run === 1) {
                    DB::flushQueryLog();
                    DB::enableQueryLog();
                }
                $preview = $this->post('/api/v1/staff/catalog/transfers/preview', [
                    'mode' => 'create_only',
                    'file' => UploadedFile::fake()->createWithContent("scale-{$size}-{$run}.csv", CatalogSpreadsheet::writeCsv($rows)),
                ])->assertCreated()->json('data');
                $previewMs = (hrtime(true) - $started) / 1_000_000;
                $queries = $size === 50 && $run === 1 ? count(DB::getQueryLog()) : null;
                DB::disableQueryLog();
                $this->assertSame('ready', $preview['status']);
                config(['queue.default' => 'database']);
                $execStarted = hrtime(true);
                $this->postJson("/api/v1/staff/catalog/transfers/{$preview['id']}/execute", ['confirm' => true])->assertOk()
                    ->assertJsonPath('data.status', 'pending');
                $exit = Artisan::call('queue:work', ['--stop-when-empty' => true, '--max-jobs' => 8000]);
                $execMs = (hrtime(true) - $execStarted) / 1_000_000;
                $this->assertSame(0, $exit);
                $this->assertSame('completed', $this->getJson("/api/v1/staff/catalog/transfers/{$preview['id']}")->json('data.status'));
                $exportStarted = hrtime(true);
                $this->postJson('/api/v1/staff/catalog/transfers/export', [
                    'format' => 'csv',
                    'brand_id' => $brand->id,
                ])->assertOk();
                $exportMs = (hrtime(true) - $exportStarted) / 1_000_000;
                $peak = memory_get_peak_usage(true);
                $samples[$size][] = compact('previewMs', 'execMs', 'exportMs', 'queries', 'peak', 'memory');
                fwrite(STDERR, sprintf(
                    "CAT21_SCALE size=%d run=%d preview_ms=%.2f exec_ms=%.2f export_ms=%.2f queries=%s peak=%d failed=0\n",
                    $size,
                    $run,
                    $previewMs,
                    $execMs,
                    $exportMs,
                    $queries === null ? 'n/a' : (string) $queries,
                    $peak,
                ));
            }
        }
        $fifty = array_column($samples[50], 'execMs');
        sort($fifty);
        $this->assertCount(3, $fifty);
        fwrite(STDERR, sprintf("CAT21_SCALE_P50 size=50 exec_ms=%.2f\n", $fifty[1]));
        $this->assertGreaterThan(50, Product::query()->count());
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
        return [
            Brand::factory()->create(['name' => 'CAT21 Mill']),
            Category::factory()->create(['name' => 'CAT21 Shirts']),
        ];
    }

    private function shirtAxes(): void
    {
        $color = Attribute::query()->create(['code' => 'cat21_color', 'name' => 'Color', 'type' => 'enum', 'is_variant_axis' => true, 'is_active' => true]);
        $size = Attribute::query()->create(['code' => 'cat21_size', 'name' => 'Size', 'type' => 'enum', 'is_variant_axis' => true, 'is_active' => true]);
        AttributeOption::query()->create(['attribute_id' => $color->id, 'value' => 'black', 'label' => 'Black']);
        AttributeOption::query()->create(['attribute_id' => $size->id, 'value' => 'm', 'label' => 'M']);
        AttributeOption::query()->create(['attribute_id' => $size->id, 'value' => 'l', 'label' => 'L']);
    }

    /**
     * @return list<array<string, string>>
     */
    private function shirtRows(Brand $brand, Category $category): array
    {
        $base = [
            'product_group' => 'CAT21-SHIRT',
            'product_name' => 'CAT21 Test Cotton Shirt',
            'product_slug' => 'cat21-test-cotton-shirt',
            'brand' => $brand->name,
            'category' => $category->name,
            'summary' => 'Isolated fixture',
            'description' => 'Isolated fixture',
            'status' => 'draft',
            'variant_name' => 'Black / M',
            'price' => '1800.00',
            'compare_at_price' => '2000.00',
            'weight_grams' => '180',
            'media_ids' => '',
            'seo_title' => 'CAT21 shirt',
            'seo_description' => 'Isolated',
        ];

        return [
            array_merge($base, [
                'variant_sku' => 'CAT21-SHIRT-BLACK-M',
                'variant_attributes' => 'Color=Black;Size=M',
            ]),
            array_merge($base, [
                'variant_sku' => 'CAT21-SHIRT-BLACK-L',
                'variant_name' => 'Black / L',
                'variant_attributes' => 'Color=Black;Size=L',
                'price' => '1850.00',
            ]),
        ];
    }

    /**
     * @return list<string>
     */
    private function labels(ProductVariant $variant): array
    {
        return $variant->attributeValues()->with('option')->get()->map(fn ($value) => (string) $value->option?->label)->all();
    }

}
