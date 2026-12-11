<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        $dbConnection = (string) env('DB_CONNECTION', 'sqlite');
        $dbDatabase = (string) env('DB_DATABASE', '');

        if ($dbConnection === 'sqlite' && $dbDatabase !== '' && $dbDatabase !== ':memory:') {
            $resolvedPath = str_starts_with($dbDatabase, '/') || preg_match('/^[A-Za-z]:[\\\\\/]/', $dbDatabase) === 1
                ? $dbDatabase
                : dirname(__DIR__).DIRECTORY_SEPARATOR.$dbDatabase;

            if (! is_file($resolvedPath)) {
                $dir = dirname($resolvedPath);
                if (! is_dir($dir)) {
                    mkdir($dir, 0777, true);
                }
                touch($resolvedPath);
            }
        }

        parent::setUp();
    }
}
