<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CrmConversation extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'handoff_at' => 'datetime',
            'last_message_at' => 'datetime',
            'is_sandbox_channel' => 'boolean',
            'meta' => 'array',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function ticket(): BelongsTo
    {
        return $this->belongsTo(SupportTicket::class, 'support_ticket_id');
    }

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function handoffTo(): BelongsTo
    {
        return $this->belongsTo(User::class, 'handoff_to');
    }

    public function messages(): HasMany
    {
        return $this->hasMany(CrmMessage::class);
    }

    public function events(): HasMany
    {
        return $this->hasMany(CrmMessageEvent::class);
    }

    public function auditLogs(): HasMany
    {
        return $this->hasMany(ConversationAuditLog::class);
    }

    public function aiSuggestions(): HasMany
    {
        return $this->hasMany(AiReplySuggestion::class);
    }
}
