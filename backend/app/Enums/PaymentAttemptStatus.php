<?php

namespace App\Enums;

enum PaymentAttemptStatus: string
{
    case Initiated = 'initiated';
    case RequiresAction = 'requires_action';
    case Pending = 'pending';
    case Authorized = 'authorized';
    case Captured = 'succeeded'; // stored as succeeded in DB for Phase 13 compat
    case Failed = 'failed';
    case Cancelled = 'cancelled';
    case Unknown = 'unknown';

    public function isTerminal(): bool
    {
        return in_array($this, [self::Captured, self::Failed, self::Cancelled], true);
    }
}
