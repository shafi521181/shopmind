<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

/*
|--------------------------------------------------------------------------
| Production scheduler (Phase 30)
| Requires `php artisan schedule:run` every minute (systemd timer / cron).
|--------------------------------------------------------------------------
*/

Schedule::command('queue:prune-failed --hours=168')->daily()->at('03:15');
Schedule::command('model:prune')->daily()->at('03:30');

// Checkpoint C — CMS publication scheduler (timezone Asia/Dhaka via app/schedule config).
Schedule::command('cms:process-schedules')->everyMinute()->withoutOverlapping();

// SHIP-1C — bounded courier tracking poll (Pathao/Steadfast open shipments).
if ((bool) config('shopmind.shipping_sync.schedule_enabled', true)) {
    Schedule::command('shipping:sync-tracking')
        ->everyTenMinutes()
        ->withoutOverlapping();
}

// PAY-1C — bounded payment reconciliation via provider queryStatus APIs.
if ((bool) config('shopmind.payments.reconcile.schedule_enabled', true)) {
    Schedule::command('payments:reconcile-pending')
        ->everyFiveMinutes()
        ->withoutOverlapping();
}

// ABANDON-1 — queue eligible abandoned cart recovery emails (mock mail by default).
if ((bool) config('shopmind.abandoned_cart.schedule_enabled', true)) {
    Schedule::command('commerce:queue-abandoned-cart-recovery')
        ->hourly()
        ->withoutOverlapping();
}
