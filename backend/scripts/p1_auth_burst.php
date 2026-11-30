<?php

use App\Models\User;
use Illuminate\Contracts\Console\Kernel;

require __DIR__.'/../vendor/autoload.php';
$app = require __DIR__.'/../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

$admin = User::query()->where('email', 'admin@shopmind.local')->first();
$token = $admin->createToken('p1-burst')->plainTextToken;
echo 'expected_auth_sha='.hash('sha256', 'Bearer '.$token).PHP_EOL;
$base = rtrim($argv[1] ?? 'http://127.0.0.1:8001', '/');
$url = $base.'/api/v1/staff/catalog/products?per_page=1';
$batches = (int) ($argv[2] ?? 5);
$n = (int) ($argv[3] ?? 20);

for ($batch = 1; $batch <= $batches; $batch++) {
    $mh = curl_multi_init();
    $handles = [];
    $t0 = hrtime(true);
    for ($i = 0; $i < $n; $i++) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HEADER => true,
            CURLOPT_TIMEOUT => 30,
            CURLOPT_HTTPHEADER => [
                'Accept: application/json',
                'Authorization: Bearer '.$token,
                'X-P1-Profile: 1',
                'X-Request-Id: b'.$batch.'-'.$i,
            ],
        ]);
        curl_multi_add_handle($mh, $ch);
        $handles[] = $ch;
    }
    $running = null;
    do {
        $status = curl_multi_exec($mh, $running);
        if ($running > 0) {
            curl_multi_select($mh, 1.0);
        }
    } while ($running > 0 && $status === CURLM_OK);
    $wall = (hrtime(true) - $t0) / 1e6;
    $counts = [];
    foreach ($handles as $i => $ch) {
        $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $raw = (string) curl_multi_getcontent($ch);
        $headerSize = (int) curl_getinfo($ch, CURLINFO_HEADER_SIZE);
        $headers = substr($raw, 0, $headerSize);
        $body = substr($raw, $headerSize);
        $counts[$code] = ($counts[$code] ?? 0) + 1;
        if ($code !== 200) {
            $bearer = 'unknown';
            if (preg_match('/X-P1-Bearer:\s*(\d)/i', $headers, $m)) {
                $bearer = $m[1];
            }
            $authLen = 'unknown';
            if (preg_match('/X-P1-Authorization-Length:\s*(\d+)/i', $headers, $m)) {
                $authLen = $m[1];
            }
            echo "batch {$batch} i {$i} status {$code} bearer {$bearer} authLen {$authLen} body ".substr(trim($body), 0, 160).PHP_EOL;
        }
        curl_multi_remove_handle($mh, $ch);
        curl_close($ch);
    }
    curl_multi_close($mh);
    echo "batch {$batch} wall_ms=".round($wall, 1).' '.json_encode($counts).PHP_EOL;
}

$admin->tokens()->where('name', 'p1-burst')->delete();
