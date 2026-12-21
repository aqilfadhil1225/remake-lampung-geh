<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Swagger / OpenAPI Documentation
    |--------------------------------------------------------------------------
    |
    | Enabled by default outside production, or explicitly via API_DOCS_ENABLED.
    | Reads the single-source-of-truth OpenAPI 3.1.0 contract from contract/openapi.json.
    |
    */
    'enabled' => filter_var(
        env('API_DOCS_ENABLED', env('APP_ENV', 'production') !== 'production'),
        FILTER_VALIDATE_BOOLEAN
    ),

    'spec_path' => base_path('../contract/openapi.json'),
];
