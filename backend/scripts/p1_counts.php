<?php

use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;

require __DIR__.'/../vendor/autoload.php';
$app = require __DIR__.'/../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

$tables = [
    'products', 'product_variants', 'categories', 'brands', 'attributes', 'attribute_options',
    'orders', 'users', 'inventory_balances', 'inventory_movements', 'warehouses', 'suppliers',
    'purchase_orders', 'coupons', 'campaigns', 'cms_pages', 'cms_media', 'media',
    'cms_articles', 'reviews', 'support_tickets', 'payment_transactions', 'audit_events',
];

foreach ($tables as $table) {
    try {
        echo $table.'='.DB::table($table)->count().PHP_EOL;
    } catch (Throwable $e) {
        echo $table.'=ERR'.PHP_EOL;
    }
}
