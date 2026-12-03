<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Cross-Origin Resource Sharing (CORS) Configuration
    |--------------------------------------------------------------------------
    |
    | Allowed frontend origins are read from FRONTEND_ORIGINS (comma-separated).
    | Wildcard (*) is intentionally NOT allowed: credentials-aware origins must
    | be enumerated explicitly.
    |
    */

    'paths' => ['api/*'],

    'allowed_methods' => ['*'],

    'allowed_origins' => array_values(array_filter(array_map(
        'trim',
        explode(',', (string) env(
            'FRONTEND_ORIGINS',
            'http://127.0.0.1:3000,http://localhost:3000'
        ))
    ))),

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    'supports_credentials' => false,

];
