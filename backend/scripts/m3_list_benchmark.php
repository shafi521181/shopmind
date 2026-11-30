<?php

/**
 * M3 list endpoint SQL/payload micro-benchmark (CLI, no HTTP/auth overhead).
 * Run: php scripts/m3_list_benchmark.php
 */

use App\Http\Resources\Catalog\AdminProductListResource;
use App\Http\Resources\Commerce\AdminOrderListResource;
use App\Models\Brand;
use App\Models\CmsPage;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use App\Enums\UserType;
use App\Services\Catalog\ProductQueryService;
use App\Services\Commerce\OrderService;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;

require __DIR__.'/../vendor/autoload.php';
$app = require __DIR__.'/../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

function bench(string $module, callable $fn): array
{
    DB::flushQueryLog();
    DB::enableQueryLog();
    $t0 = microtime(true);
    $result = $fn();
    $ms = (microtime(true) - $t0) * 1000;
    $log = DB::getQueryLog();
    $payload = is_string($result['payload'] ?? null)
        ? $result['payload']
        : json_encode($result['payload'] ?? null);

    return [
        'module' => $module,
        'rows' => $result['rows'] ?? null,
        'total' => $result['total'] ?? null,
        'query_count' => count($log),
        'db_wall_ms' => round($ms, 2),
        'sql_time_ms' => round(array_sum(array_map(fn ($q) => (float) ($q['time'] ?? 0), $log)), 2),
        'payload_bytes' => strlen((string) $payload),
    ];
}

$out = [];

$out[] = bench('products', function () {
    $paginator = app(ProductQueryService::class)->listForStaff(['per_page' => 25, 'page' => 1]);
    $payload = AdminProductListResource::collection($paginator)->resolve();

    return [
        'rows' => $paginator->count(),
        'total' => $paginator->total(),
        'payload' => $payload,
    ];
});

$out[] = bench('orders', function () {
    $paginator = app(OrderService::class)->listForAdmin(['per_page' => 25, 'page' => 1]);
    $payload = AdminOrderListResource::collection($paginator)->resolve();

    return [
        'rows' => $paginator->count(),
        'total' => $paginator->total(),
        'payload' => $payload,
    ];
});

$out[] = bench('customers', function () {
    $paginator = User::query()
        ->where('type', UserType::Customer)
        ->with('profile')
        ->orderByDesc('id')
        ->paginate(25);
    $payload = $paginator->items();

    return [
        'rows' => $paginator->count(),
        'total' => $paginator->total(),
        'payload' => $payload,
    ];
});

$out[] = bench('cms_pages', function () {
    $paginator = CmsPage::query()->withCount('sections')->orderByDesc('id')->paginate(25);
    $payload = $paginator->items();

    return [
        'rows' => $paginator->count(),
        'total' => $paginator->total(),
        'payload' => $payload,
    ];
});

$out[] = bench('brands', function () {
    $paginator = Brand::query()->orderBy('name')->paginate(25);
    $payload = $paginator->items();

    return [
        'rows' => $paginator->count(),
        'total' => $paginator->total(),
        'payload' => $payload,
    ];
});

$out[] = bench('categories_full_tree', function () {
    $rows = \App\Models\Category::query()
        ->with(['children', 'specificationTemplates', 'attributes', 'parent'])
        ->orderBy('sort_order')
        ->orderBy('name')
        ->get();

    return [
        'rows' => $rows->count(),
        'total' => $rows->count(),
        'payload' => $rows->toArray(),
    ];
});

$out[] = bench('orders_count', function () {
    return [
        'rows' => 0,
        'total' => Order::query()->count(),
        'payload' => '',
    ];
});

$out[] = bench('products_count', function () {
    return [
        'rows' => 0,
        'total' => Product::query()->count(),
        'payload' => '',
    ];
});

echo json_encode(['measured_at' => date('c'), 'results' => $out], JSON_PRETTY_PRINT).PHP_EOL;
