<?php

namespace App\Services\Tracking\Transports;

interface TrackingTransport
{
    /**
     * @param  array<string, mixed>  $payload
     * @return array{ok: bool, mode: string, response: array<string, mixed>}
     */
    public function sendGa4(array $payload): array;

    /**
     * @param  array<string, mixed>  $payload
     * @return array{ok: bool, mode: string, response: array<string, mixed>}
     */
    public function sendMetaCapi(array $payload): array;
}
