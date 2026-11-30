<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

/**
 * Local-only request profile. Headers are emitted only when APP_DEBUG is on
 * and the caller sends X-P1-Profile: 1. No timing work otherwise.
 */
class ProfileApiRequest
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! config('app.debug') || $request->headers->get('X-P1-Profile') !== '1') {
            return $next($request);
        }

        $started = hrtime(true);
        DB::flushQueryLog();
        DB::enableQueryLog();

        $response = $next($request);

        $log = DB::getQueryLog();
        DB::disableQueryLog();
        $sqlMs = array_sum(array_map(static fn (array $q): float => (float) ($q['time'] ?? 0), $log));
        $appMs = (hrtime(true) - $started) / 1e6;

        $response->headers->set('X-P1-Sql-Count', (string) count($log));
        $response->headers->set('X-P1-Sql-Ms', (string) round($sqlMs, 2));
        $response->headers->set('X-P1-App-Ms', (string) round($appMs, 2));
        $response->headers->set('X-P1-Memory', (string) memory_get_peak_usage(true));
        $response->headers->set('Server-Timing', sprintf('app;dur=%.2f, sql;dur=%.2f', $appMs, $sqlMs));

        return $response;
    }
}
