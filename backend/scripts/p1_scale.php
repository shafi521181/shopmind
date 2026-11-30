<?php

use App\Services\Catalog\ProductQueryService;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;

require __DIR__.'/../vendor/autoload.php';
$app = require __DIR__.'/../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

$name = 'shopmind_p1_perf';
DB::statement("CREATE DATABASE IF NOT EXISTS `{$name}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");

$mysql = config('database.connections.mysql');
$mysql['database'] = $name;
config(['database.connections.perf' => $mysql]);
DB::purge('perf');

echo Artisan::call('migrate', ['--database' => 'perf', '--force' => true]);
echo Artisan::output();

$now = now()->toDateTimeString();
$conn = DB::connection('perf');

if ($conn->table('categories')->count() === 0) {
    $conn->table('categories')->insert([
        'name' => 'Perf',
        'slug' => 'perf',
        'is_active' => 1,
        'sort_order' => 0,
        'created_at' => $now,
        'updated_at' => $now,
    ]);
    $conn->table('brands')->insert([
        'name' => 'Perf',
        'slug' => 'perf',
        'is_active' => 1,
        'created_at' => $now,
        'updated_at' => $now,
    ]);
    $conn->table('warehouses')->insert([
        'code' => 'PERF',
        'name' => 'Perf',
        'status' => 'active',
        'is_default' => 1,
        'created_at' => $now,
        'updated_at' => $now,
    ]);
}

$target = (int) ($argv[1] ?? 1000);
$have = (int) $conn->table('products')->count();
echo "have={$have} target={$target}\n";

for ($start = $have; $start < $target; $start += 500) {
    $end = min($target, $start + 500);
    $products = [];
    for ($i = $start; $i < $end; $i++) {
        $products[] = [
            'brand_id' => 1,
            'category_id' => 1,
            'name' => "Perf Product {$i}",
            'slug' => "perf-product-{$i}",
            'status' => 'published',
            'currency_code' => 'BDT',
            'default_price_amount_minor' => 100000 + ($i % 50000),
            'is_featured' => 0,
            'published_at' => $now,
            'created_at' => $now,
            'updated_at' => $now,
        ];
    }
    $conn->table('products')->insert($products);

    $variants = [];
    $media = [];
    $balances = [];
    for ($i = $start; $i < $end; $i++) {
        $productId = $i + 1;
        $variants[] = [
            'product_id' => $productId,
            'sku' => "PERF-{$i}",
            'name' => "Default {$i}",
            'status' => 'active',
            'currency_code' => 'BDT',
            'price_amount_minor' => 100000 + ($i % 50000),
            'is_default' => 1,
            'created_at' => $now,
            'updated_at' => $now,
        ];
        $media[] = [
            'product_id' => $productId,
            'path' => "catalog/perf/{$i}.jpg",
            'alt_text' => "Perf {$i}",
            'kind' => 'image',
            'sort_order' => 0,
            'is_primary' => 1,
            'created_at' => $now,
            'updated_at' => $now,
        ];
    }
    $conn->table('product_variants')->insert($variants);
    $conn->table('product_media')->insert($media);

    $firstVariant = (int) $conn->table('product_variants')->where('sku', "PERF-{$start}")->value('id');
    for ($i = $start; $i < $end; $i++) {
        $balances[] = [
            'warehouse_id' => 1,
            'product_variant_id' => $firstVariant + ($i - $start),
            'on_hand' => 10,
            'reserved' => 0,
            'incoming' => 0,
            'created_at' => $now,
            'updated_at' => $now,
        ];
    }
    $conn->table('inventory_balances')->insert($balances);
    echo "inserted through {$end}\n";
}

config(['database.default' => 'perf']);
DB::purge('perf');
DB::reconnect('perf');

$service = app(ProductQueryService::class);
DB::flushQueryLog();
DB::enableQueryLog();
$started = hrtime(true);
$page = $service->listForStaff(['per_page' => 25, 'page' => 1]);
$ms = (hrtime(true) - $started) / 1e6;
$log = DB::getQueryLog();
$sql = array_sum(array_map(static fn ($q) => (float) ($q['time'] ?? 0), $log));
echo 'rows='.$page->total().' page='.$page->count().' app_ms='.round($ms, 2).' queries='.count($log).' sql_ms='.round($sql, 2).PHP_EOL;

foreach ($log as $query) {
    if (($query['time'] ?? 0) < 5) {
        continue;
    }
    $explain = DB::select('EXPLAIN '.$query['query'], $query['bindings']);
    echo 'SLOW '.round($query['time'], 2).'ms '.$query['query'].PHP_EOL;
    echo json_encode($explain).PHP_EOL;
}
