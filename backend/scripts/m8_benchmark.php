<?php

/**
 * M8 Performance Benchmark — measures both CLI controller SQL/payload AND live HTTP p50/p95 latency.
 * Run: php scripts/m8_benchmark.php
 */

use App\Enums\StaffRole;
use App\Http\Controllers\Api\V1\Ai\AiAdminController;
use App\Http\Controllers\Api\V1\Analytics\AnalyticsController;
use App\Http\Controllers\Api\V1\Catalog\AdminProductController;
use App\Http\Controllers\Api\V1\Cms\CmsPageController;
use App\Http\Controllers\Api\V1\Commerce\AdminOrderController;
use App\Http\Controllers\Api\V1\Crm\CustomerCrmController;
use App\Http\Controllers\Api\V1\Governance\AuditAdminController;
use App\Http\Controllers\Api\V1\Governance\SettingsAdminController;
use App\Http\Controllers\Api\V1\Inventory\BalanceController;
use App\Models\CmsPage;
use App\Models\User;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

require __DIR__.'/../vendor/autoload.php';
$app = require __DIR__.'/../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

$admin = User::query()->where('email', 'admin@shopmind.local')->first()
    ?? User::factory()->staff(StaffRole::Admin)->create();
Auth::login($admin);

function cliBench(string $name, callable $fn): array
{
    DB::flushQueryLog();
    DB::enableQueryLog();
    $t0 = microtime(true);
    $res = $fn();
    $wallMs = (microtime(true) - $t0) * 1000;
    $log = DB::getQueryLog();
    $json = $res->getContent();

    return [
        'endpoint' => $name,
        'query_count' => count($log),
        'wall_ms' => round($wallMs, 2),
        'sql_ms' => round(array_sum(array_map(fn ($q) => (float) ($q['time'] ?? 0), $log)), 2),
        'payload_bytes' => strlen((string) $json),
    ];
}

function makeReq(string $uri, User $user): Request
{
    $r = Request::create($uri, 'GET');
    $r->setUserResolver(fn () => $user);

    return $r;
}

$firstPage = CmsPage::query()->first();

// Cold + Warm SQL benchmark
$cliCold = [
    cliBench('analytics_dashboard', fn () => app(AnalyticsController::class)->dashboard(makeReq('/?channel=all', $admin))),
    cliBench('products_index', fn () => app(AdminProductController::class)->index(makeReq('/?per_page=25', $admin))),
    cliBench('orders_index', fn () => app(AdminOrderController::class)->index(makeReq('/?per_page=25', $admin))),
    cliBench('customers_index', fn () => app(CustomerCrmController::class)->index(makeReq('/?per_page=25', $admin))),
    cliBench('cms_pages_index', fn () => app(CmsPageController::class)->index(makeReq('/?per_page=25', $admin))),
    cliBench('cms_visual_show', fn () => $firstPage ? app(CmsPageController::class)->show($firstPage) : response()->json(['data' => null])),
    cliBench('inventory_balances', fn () => app(BalanceController::class)->index(makeReq('/?per_page=25', $admin))),
    cliBench('ai_usage', fn () => app(AiAdminController::class)->usage(makeReq('/?paginated=1&per_page=25', $admin))),
    cliBench('settings_index', fn () => app(SettingsAdminController::class)->index(makeReq('/', $admin))),
    cliBench('audit_events', fn () => app(AuditAdminController::class)->index(makeReq('/?per_page=25', $admin))),
];

$cliWarm = [
    cliBench('analytics_dashboard', fn () => app(AnalyticsController::class)->dashboard(makeReq('/?channel=all', $admin))),
    cliBench('products_index', fn () => app(AdminProductController::class)->index(makeReq('/?per_page=25', $admin))),
    cliBench('orders_index', fn () => app(AdminOrderController::class)->index(makeReq('/?per_page=25', $admin))),
    cliBench('customers_index', fn () => app(CustomerCrmController::class)->index(makeReq('/?per_page=25', $admin))),
    cliBench('cms_pages_index', fn () => app(CmsPageController::class)->index(makeReq('/?per_page=25', $admin))),
    cliBench('cms_visual_show', fn () => $firstPage ? app(CmsPageController::class)->show($firstPage) : response()->json(['data' => null])),
    cliBench('inventory_balances', fn () => app(BalanceController::class)->index(makeReq('/?per_page=25', $admin))),
    cliBench('ai_usage', fn () => app(AiAdminController::class)->usage(makeReq('/?paginated=1&per_page=25', $admin))),
    cliBench('settings_index', fn () => app(SettingsAdminController::class)->index(makeReq('/', $admin))),
    cliBench('audit_events', fn () => app(AuditAdminController::class)->index(makeReq('/?per_page=25', $admin))),
];

// Live HTTP benchmark against http://127.0.0.1:8000 using temporary Sanctum bearer token
$token = $admin->createToken('m8-bench')->plainTextToken;
$httpEndpoints = [
    'analytics_dashboard' => '/api/v1/staff/analytics/dashboard?channel=all',
    'products_index' => '/api/v1/staff/catalog/products?per_page=25',
    'orders_index' => '/api/v1/staff/orders?per_page=25',
    'customers_index' => '/api/v1/staff/crm/customers?per_page=25',
    'cms_pages_index' => '/api/v1/staff/cms/pages?per_page=25',
    'cms_visual_show' => $firstPage ? "/api/v1/staff/cms/pages/{$firstPage->id}" : '/api/v1/staff/cms/pages',
    'inventory_balances' => '/api/v1/staff/inventory/balances?per_page=25',
    'ai_usage' => '/api/v1/staff/ai/usage?paginated=1&per_page=25',
    'settings_index' => '/api/v1/staff/settings',
    'audit_events' => '/api/v1/staff/audit-events?per_page=25',
];

$httpResults = [];
foreach ($httpEndpoints as $name => $path) {
    $samples = [];
    $status = 0;
    $bytes = 0;
    for ($i = 0; $i < 10; $i++) {
        $ch = curl_init('http://127.0.0.1:8000'.$path);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 15,
            CURLOPT_HTTPHEADER => [
                'Accept: application/json',
                'Authorization: Bearer '.$token,
            ],
        ]);
        $t0 = microtime(true);
        $body = curl_exec($ch);
        $ms = (microtime(true) - $t0) * 1000;
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $bytes = strlen((string) $body);
        curl_close($ch);
        $samples[] = round($ms, 2);
    }
    $coldMs = $samples[0];
    $warm = array_slice($samples, 1);
    sort($warm);
    $p50 = $warm[(int) floor(count($warm) * 0.5)] ?? $coldMs;
    $p95 = $warm[(int) min(count($warm) - 1, floor(count($warm) * 0.95))] ?? $coldMs;

    $httpResults[] = [
        'endpoint' => $name,
        'status' => $status,
        'bytes' => $bytes,
        'cold_ms' => $coldMs,
        'warm_p50_ms' => $p50,
        'warm_p95_ms' => $p95,
    ];
}

// Cleanup temporary benchmark token
$admin->tokens()->where('name', 'm8-bench')->delete();

echo json_encode([
    'measured_at' => date('c'),
    'cli_cold' => $cliCold,
    'cli_warm' => $cliWarm,
    'http_live' => $httpResults,
], JSON_PRETTY_PRINT).PHP_EOL;
