<?php

namespace App\Enums;

enum MessageDeliveryStatus: string
{
    case Recorded = 'recorded'; // local/first-party only — not provider-confirmed
    case Queued = 'queued';
    case Sent = 'sent';
    case Delivered = 'delivered'; // only after provider confirmation
    case Failed = 'failed';
    case Unknown = 'unknown';
}
