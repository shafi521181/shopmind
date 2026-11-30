<?php

namespace App\Services\Inventory;

use App\Models\IntegrationEvent;
use Illuminate\Support\Str;

class InventoryEventPublisher
{
    /**
     * @param  array<string, mixed>  $payload
     */
    public function publish(string $topic, array $payload): IntegrationEvent
    {
        return IntegrationEvent::query()->create([
            'event_id' => (string) Str::uuid(),
            'topic' => $topic,
            'payload' => $payload,
            'status' => 'pending',
            'attempts' => 0,
            'available_at' => now(),
        ]);
    }
}
