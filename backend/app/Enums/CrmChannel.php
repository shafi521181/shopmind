<?php

namespace App\Enums;

enum CrmChannel: string
{
    case Website = 'website';
    case WhatsApp = 'whatsapp';
    case Messenger = 'messenger';
    case Instagram = 'instagram';
    case Email = 'email';
    case AiEscalation = 'ai_escalation';

    public function consentPurpose(): ?string
    {
        return match ($this) {
            self::WhatsApp => 'whatsapp',
            self::Messenger => 'messenger',
            self::Instagram => 'instagram',
            self::Email => 'marketing_email',
            default => null,
        };
    }

    public function requiresOutboundConsent(): bool
    {
        return in_array($this, [self::WhatsApp, self::Messenger, self::Instagram], true);
    }
}
