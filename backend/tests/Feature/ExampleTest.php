<?php

namespace Tests\Feature;

use Tests\TestCase;

class ExampleTest extends TestCase
{
    public function test_the_application_returns_a_successful_response(): void
    {
        // Welcome page is web middleware (not API). Avoid stateful Origin so
        // Sanctum does not force DB session driver paths in this smoke test.
        $response = $this->withHeaders([
            'Origin' => '',
            'Referer' => '',
        ])->get('/');

        $response->assertStatus(200);
    }
}
