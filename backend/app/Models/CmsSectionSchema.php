<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CmsSectionSchema extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'config_schema' => 'array',
            'default_config' => 'array',
            'layout_variants' => 'array',
            'allowed_page_types' => 'array',
            'is_active' => 'boolean',
        ];
    }
}
