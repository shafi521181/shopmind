<?php

namespace App\Enums;

enum CheckoutStatus: string
{
    case Pending = 'pending';
    case Completed = 'completed';
    case Expired = 'expired';
    case Failed = 'failed';
}
