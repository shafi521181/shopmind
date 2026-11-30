<?php

namespace App\Services\Audit;

use App\Models\AuditEvent;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class AuditLogger
{
    public function record(
        string $action,
        Model $subject,
        ?array $before = null,
        ?array $after = null,
        ?User $actor = null,
        string $actorType = 'user',
        ?string $ipAddress = null,
        ?string $correlationId = null,
    ): AuditEvent {
        return AuditEvent::query()->create([
            'event_id' => (string) Str::uuid(),
            'actor_user_id' => $actor?->id,
            'actor_type' => $actorType,
            'action' => $action,
            'subject_type' => $subject->getMorphClass(),
            'subject_id' => $subject->getKey(),
            'before' => $before,
            'after' => $after,
            'ip_address' => $ipAddress,
            'correlation_id' => $correlationId,
            'occurred_at' => now(),
        ]);
    }
}
