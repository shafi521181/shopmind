<?php

namespace App\Enums;

enum UserType: string
{
    case Customer = 'customer';
    case Staff = 'staff';

    public function isCustomer(): bool
    {
        return $this === self::Customer;
    }

    public function isStaff(): bool
    {
        return $this === self::Staff;
    }
}
