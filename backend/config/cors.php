<?php

$frontend = env('FRONTEND_URL', 'http://127.0.0.1:3000');
$admin = env('ADMIN_URL', 'http://127.0.0.1:5174');

return [

    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['*'],

    'allowed_origins' => array_values(array_filter([
        $frontend,
        $admin,
        'http://localhost:3000',
        'http://localhost:5174',
    ])),

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    // Browser SPAs must read cart token from responses (also returned in cart JSON body).
    'exposed_headers' => ['X-Cart-Token', 'X-Correlation-Id'],

    'max_age' => 0,

    // Required for cookie-based SPA auth; do not use '*' origins with credentials.
    'supports_credentials' => true,

];
