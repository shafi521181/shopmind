<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // Sanctum SPA middleware starts the session only for stateful origins.
        $this->withHeaders([
            'Origin' => 'http://127.0.0.1:3000',
            'Referer' => 'http://127.0.0.1:3000/',
        ]);
    }
}
