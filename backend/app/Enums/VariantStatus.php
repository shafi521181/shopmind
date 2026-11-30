<?php

namespace App\Enums;

enum VariantStatus: string
{
    case Active = 'active';
    case Inactive = 'inactive';
    case Discontinued = 'discontinued';
}
