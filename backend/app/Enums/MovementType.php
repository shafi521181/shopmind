<?php

namespace App\Enums;

enum MovementType: string
{
    case Receive = 'receive';
    case Ship = 'ship';
    case Adjust = 'adjust';
    case TransferOut = 'transfer_out';
    case TransferIn = 'transfer_in';
    case Reserve = 'reserve';
    case Release = 'release';
    case Return = 'return';
    case Consume = 'consume';
    case Classify = 'classify';
    case Incoming = 'incoming';
    case IncomingReverse = 'incoming_reverse';
}
