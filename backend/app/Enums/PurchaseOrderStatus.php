<?php

namespace App\Enums;

enum PurchaseOrderStatus: string
{
    case Draft = 'draft';
    case Submitted = 'submitted';
    case Partial = 'partial';
    case Received = 'received';
    case Cancelled = 'cancelled';
}
