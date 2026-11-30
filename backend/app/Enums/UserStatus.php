<?php

namespace App\Enums;

enum UserStatus: string
{
    case Pending = 'pending';
    case Active = 'active';
    case Suspended = 'suspended';

    public function allowsAuthentication(): bool
    {
        return $this === self::Active || $this === self::Pending;
    }
}
