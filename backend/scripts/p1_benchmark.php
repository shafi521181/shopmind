<?php

/**
 * Checkpoint P1 baseline / after measurement.
 *
 * php scripts/p1_benchmark.php http://127.0.0.1:8000 storage/app/p1-before.json
 *
 * HTTP samples are separate from SQL time. SQL comes from X-P1-* headers
 * (debug-only ProfileApiRequest). Cold is sample 0. Warm p50/p95 exclude it.
 */

use App\Enums\StaffRole;
use App\Models\Attribute;
use App\Models\Product;
use App\Models\User;
use Illuminate\Contracts\Console\Kernel;

require __DIR__.'/../vendor/autoload.php';
$app = require __DIR__.'/../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

$base = rtrim($argv[1] ?? 'http://127.0.0.1:8000', '/');
$outFile = $argv[2] ?? storage_path('app/p1-benchmark.json');
$samples = (int) ($argv[3] ?? 21); // 1 cold + 20 warm

$admin = User::query()->where('email', 'admin@shopmind.local')->first()
    ?? User::factory()->staff(StaffRole::Admin)->create();
$token = $admin->createToken('p1-bench')->plainTextToken;

$productId = Product::query()->value('id');
$attributeId = Attribute::query()->value('id');

$endpoints = [
    'products' => '/api/v1/staff/catalog/products?per_page=25',
    'product_detail_variants' => $productId ? "/api/v1/staff/catalog/products/{$productId}" : null,
    'categories' => '/api/v1/staff/catalog/categories?per_page=25',
    'brands' => '/api/v1/staff/catalog/brands?per_page=25',
    'attributes' => '/api/v1/staff/catalog/attributes?per_page=25',
    'attribute_values' => $attributeId ? "/api/v1/staff/catalog/attributes/{$attributeId}/values?per_page=25" : null,
    'orders' => '/api/v1/staff/orders?per_page=25',
    'customers' => '/api/v1/staff/crm/customers?per_page=25',
    'inventory_balances' => '/api/v1/staff/inventory/balances?per_page=25',
    'stock_movements' => '/api/v1/staff/inventory/movements?per_page=25',
    'warehouses' => '/api/v1/staff/inventory/warehouses?per_page=25',
    'suppliers' => '/api/v1/staff/inventory/suppliers?per_page=25',
    'purchase_orders' => '/api/v1/staff/inventory/purchase-orders?per_page=25',
    'coupons' => '/api/v1/staff/promotions/coupons?per_page=25',
    'campaigns' => '/api/v1/staff/promotions/campaigns?per_page=25',
    'cms_pages' => '/api/v1/staff/cms/pages?per_page=25',
    'cms_media' => '/api/v1/staff/cms/media?per_page=25',
    'product_media' => '/api/v1/staff/catalog/media?per_page=25',
    'articles' => '/api/v1/staff/cms/articles?per_page=25',
    'reviews' => '/api/v1/staff/reviews?per_page=25',
    'tickets' => '/api/v1/staff/tickets?per_page=25',
    'finance_transactions' => '/api/v1/staff/finance/transactions?per_page=25',
    'analytics_dashboard' => '/api/v1/staff/analytics/dashboard?channel=all',
    'staff_users' => '/api/v1/staff/users?per_page=25',
    'audit_events' => '/api/v1/staff/audit-events?per_page=25',
    'public_products' => '/api/v1/catalog/products?per_page=12',
];

function percentile(array $values, float $p): ?float
{
    if ($values === []) {
        return null;
    }
    sort($values);
    $rank = ($p / 100) * (count($values) - 1);
    $low = (int) floor($rank);
    $high = (int) ceil($rank);
    if ($low === $high) {
        return $values[$low];
    }

    return $values[$low] + ($values[$high] - $values[$low]) * ($rank - $low);
}

function httpOnce(string $url, string $token): array
{
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HEADER => true,
        CURLOPT_TIMEOUT => 60,
        CURLOPT_HTTPHEADER => [
            'Accept: application/json',
            'Authorization: Bearer '.$token,
            'X-P1-Profile: 1',
        ],
    ]);
    $t0 = hrtime(true);
    $raw = curl_exec($ch);
    $elapsed = (hrtime(true) - $t0) / 1e6;
    $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $headerSize = (int) curl_getinfo($ch, CURLINFO_HEADER_SIZE);
    $connect = (float) curl_getinfo($ch, CURLINFO_CONNECT_TIME) * 1000;
    $ttfb = (float) curl_getinfo($ch, CURLINFO_STARTTRANSFER_TIME) * 1000;
    $err = curl_error($ch);
    curl_close($ch);

    $headers = is_string($raw) ? substr($raw, 0, $headerSize) : '';
    $body = is_string($raw) ? substr($raw, $headerSize) : '';
    $pick = static function (string $headers, string $name): ?string {
        return preg_match('/^'.preg_quote($name, '/').':\s*(.+)$/mi', $headers, $m) ? trim($m[1]) : null;
    };

    return [
        'status' => $status,
        'http_ms' => round($elapsed, 2),
        'connect_ms' => round($connect, 2),
        'ttfb_ms' => round($ttfb, 2),
        'bytes' => strlen($body),
        'sql_count' => $pick($headers, 'X-P1-Sql-Count'),
        'sql_ms' => $pick($headers, 'X-P1-Sql-Ms'),
        'app_ms' => $pick($headers, 'X-P1-App-Ms'),
        'memory' => $pick($headers, 'X-P1-Memory'),
        'error' => $err !== '' ? $err : null,
    ];
}

function summarize(array $rows): array
{
    $warm = array_slice($rows, 1);
    $warmHttp = array_map(static fn ($r) => $r['http_ms'], $warm);
    $ok = array_values(array_filter($rows, static fn ($r) => $r['status'] >= 200 && $r['status'] < 300));
    $profiled = $ok[count($ok) - 1] ?? $rows[0];

    return [
        'status' => $rows[0]['status'] ?? 0,
        'bytes' => $profiled['bytes'] ?? 0,
        'sql_count' => $profiled['sql_count'] !== null ? (int) $profiled['sql_count'] : null,
        'sql_ms' => $profiled['sql_ms'] !== null ? (float) $profiled['sql_ms'] : null,
        'app_ms' => $profiled['app_ms'] !== null ? (float) $profiled['app_ms'] : null,
        'memory_bytes' => $profiled['memory'] !== null ? (int) $profiled['memory'] : null,
        'cold_http_ms' => $rows[0]['http_ms'] ?? null,
        'warm_p50_ms' => $warmHttp === [] ? null : round(percentile($warmHttp, 50), 2),
        'warm_p95_ms' => $warmHttp === [] ? null : round(percentile($warmHttp, 95), 2),
        'warm_connect_p50_ms' => $warm === [] ? null : round(percentile(array_map(static fn ($r) => $r['connect_ms'], $warm), 50), 2),
        'error' => $rows[0]['error'] ?? null,
    ];
}

$results = [];
foreach ($endpoints as $name => $path) {
    if ($path === null) {
        $results[$name] = ['status' => 'skipped', 'reason' => 'no fixture row'];
        fwrite(STDERR, "{$name} skipped\n");
        continue;
    }
    $rows = [];
    for ($i = 0; $i < $samples; $i++) {
        $rows[] = httpOnce($base.$path, $token);
    }
    $results[$name] = summarize($rows);
    $s = $results[$name];
    fwrite(STDERR, sprintf(
        "%s status=%s cold=%.0f p50=%s p95=%s sql=%s/%s bytes=%s\n",
        $name,
        $s['status'],
        $s['cold_http_ms'],
        $s['warm_p50_ms'],
        $s['warm_p95_ms'],
        $s['sql_count'],
        $s['sql_ms'],
        $s['bytes'],
    ));
}

function concurrent(string $url, string $token, int $n): array
{
    $mh = curl_multi_init();
    $handles = [];
    $t0 = hrtime(true);
    for ($i = 0; $i < $n; $i++) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 90,
            CURLOPT_HTTPHEADER => [
                'Accept: application/json',
                'Authorization: Bearer '.$token,
            ],
        ]);
        curl_multi_add_handle($mh, $ch);
        $handles[] = $ch;
    }
    $running = null;
    do {
        curl_multi_exec($mh, $running);
        curl_multi_select($mh, 1.0);
    } while ($running > 0);
    $elapsed = (hrtime(true) - $t0) / 1e6;
    $times = [];
    $statuses = [];
    foreach ($handles as $ch) {
        $times[] = (float) curl_getinfo($ch, CURLINFO_TOTAL_TIME) * 1000;
        $statuses[] = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_multi_remove_handle($mh, $ch);
        curl_close($ch);
    }
    curl_multi_close($mh);
    sort($times);

    return [
        'n' => $n,
        'wall_ms' => round($elapsed, 2),
        'slowest_ms' => round(max($times), 2),
        'p50_ms' => round(percentile($times, 50), 2),
        'statuses' => array_count_values($statuses),
    ];
}

$productUrl = $base.'/api/v1/staff/catalog/products?per_page=25';
$concurrency = [];
foreach ([1, 5, 10, 20] as $n) {
    $concurrency[] = concurrent($productUrl, $token, $n);
    fwrite(STDERR, "concurrency {$n} wall={$concurrency[array_key_last($concurrency)]['wall_ms']}\n");
}

$admin->tokens()->where('name', 'p1-bench')->delete();

$report = [
    'measured_at' => date('c'),
    'base_url' => $base,
    'samples' => $samples,
    'php' => PHP_VERSION,
    'sapi' => PHP_SAPI,
    'opcache' => extension_loaded('Zend OPcache') || extension_loaded('opcache'),
    'endpoints' => $results,
    'concurrency_products' => $concurrency,
];

file_put_contents($outFile, json_encode($report, JSON_PRETTY_PRINT));
fwrite(STDERR, "wrote {$outFile}\n");
