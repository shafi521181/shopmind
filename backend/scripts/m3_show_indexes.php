<?php

require __DIR__.'/../vendor/autoload.php';
$app = require __DIR__.'/../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

foreach (['products', 'orders', 'users', 'cms_pages', 'product_variants', 'inventory_balances'] as $t) {
    echo "== {$t} ==\n";
    foreach (DB::select('SHOW INDEX FROM '.$t) as $i) {
        echo $i->Key_name.' | '.$i->Column_name.PHP_EOL;
    }
}
