<?php

/**
 * M6 Commerce Operations list SQL/payload benchmark (CLI, no HTTP/auth overhead).
 * Run: php scripts/m6_list_benchmark.php
 */

use App\Http\Controllers\Api\V1\Catalog\AdminAttributeController;
use App\Http\Controllers\Api\V1\Catalog\AdminCategoryController;
use App\Http\Controllers\Api\V1\Finance\FinanceReportController;
use App\Http\Controllers\Api\V1\Inventory\BalanceController;
use App\Http\Controllers\Api\V1\Inventory\SupplierController;
use App\Http\Controllers\Api\V1\Promotions\PromotionController;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

require __DIR__.'/../vendor/autoload.php';
$app = require __DIR__.'/../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

function m6Bench(string $name, callable $fn): array
{
    DB::flushQueryLog();
    DB::enableQueryLog();
    $t0 = microtime(true);
    $res = $fn();
    $ms = (microtime(true) - $t0) * 1000;
    $log = DB::getQueryLog();
    $json = $res->getContent();

    return [
        'endpoint' => $name,
        'query_count' => count($log),
        'wall_ms' => round($ms, 2),
        'sql_ms' => round(array_sum(array_map(fn ($q) => (float) ($q['time'] ?? 0), $log)), 2),
        'payload_bytes' => strlen((string) $json),
    ];
}

$out = [
    m6Bench('categories_light', fn () => app(AdminCategoryController::class)->index(Request::create('/?light=1'))),
    m6Bench('categories_paginated', fn () => app(AdminCategoryController::class)->index(Request::create('/?paginated=1&per_page=25'))),
    m6Bench('categories_full_tree', fn () => app(AdminCategoryController::class)->index(Request::create('/'))),
    m6Bench('attributes_paginated', fn () => app(AdminAttributeController::class)->index(Request::create('/?paginated=1&per_page=25'))),
    m6Bench('inventory_balances', fn () => app(BalanceController::class)->index(Request::create('/?per_page=25'))),
    m6Bench('suppliers', fn () => app(SupplierController::class)->index(Request::create('/?per_page=25'))),
    m6Bench('coupons', fn () => app(PromotionController::class)->indexCoupons(Request::create('/?per_page=25'))),
    m6Bench('finance_transactions', fn () => app(FinanceReportController::class)->paymentTransactions(Request::create('/?per_page=25'))),
];

echo json_encode(['measured_at' => date('c'), 'results' => $out], JSON_PRETTY_PRINT).PHP_EOL;
