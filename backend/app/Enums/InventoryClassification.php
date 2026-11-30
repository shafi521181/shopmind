<?php

namespace App\Enums;

enum InventoryClassification: string
{
    case OnHand = 'on_hand';
    case Damaged = 'damaged';
    case Quarantine = 'quarantine';
    case Blocked = 'blocked';

    public function isSellableBucket(): bool
    {
        return $this === self::OnHand;
    }
}
