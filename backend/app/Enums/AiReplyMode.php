<?php

namespace App\Enums;

enum AiReplyMode: string
{
    case Automatic = 'automatic';
    case ApprovalRequired = 'approval_required';
    case HumanOnly = 'human_only';
}
