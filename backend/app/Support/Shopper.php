<?php

namespace App\Support;

use App\Models\User;

class Shopper
{
    /**
     * Storefront cart and checkout bind only customer accounts.
     * A staff Sanctum session must not claim a shopper cart.
     */
    public static function customer(?User $user): ?User
    {
        return $user?->isCustomer() ? $user : null;
    }
}
