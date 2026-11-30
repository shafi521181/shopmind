<?php

namespace App\Enums;

enum CatalogBulkJobStatus: string
{
    case Pending = 'pending';
    case Ready = 'ready';
    case Processing = 'processing';
    case Completed = 'completed';
    case Failed = 'failed';
    case Cancelled = 'cancelled';
}
