<?php

use App\Services\Catalog\ProductQueryService;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;

require __DIR__.'/../vendor/autoload.php';
$app = require __DIR__.'/../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

config(['database.connections.perf' => array_merge(config('database.connections.mysql'), [
    'database' => 'shopmind_p1_perf',
])]);
DB::purge('perf');

echo Artisan::call('migrate', ['--database' => 'perf', '--force' => true, '--path' => 'database/migrations/2026_11_20_000000_add_p1_product_list_index.php']);
echo Artisan::output();

config(['database.default' => 'perf']);
DB::purge('perf');
DB::reconnect('perf');

$service = app(ProductQueryService::class);
DB::enableQueryLog();
$started = hrtime(true);
$page = $service->listForStaff(['per_page' => 25, 'page' => 1]);
$ms = (hrtime(true) - $started) / 1e6;
$log = DB::getQueryLog();
$sql = array_sum(array_map(static fn ($q) => (float) ($q['time'] ?? 0), $log));
echo 'rows='.$page->total().' app_ms='.round($ms, 2).' queries='.count($log).' sql_ms='.round($sql, 2).PHP_EOL;
foreach ($log as $query) {
    echo round($query['time'], 2).'ms '.$query['query'].PHP_EOL;
    if (($query['time'] ?? 0) >= 5) {
        echo json_encode(DB::select('EXPLAIN '.$query['query'], $query['bindings'])).PHP_EOL;
    }
}
