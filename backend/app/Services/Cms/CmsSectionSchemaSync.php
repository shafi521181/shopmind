<?php

namespace App\Services\Cms;

use App\Models\CmsSectionSchema;
use Illuminate\Support\Facades\DB;

class CmsSectionSchemaSync
{
    public function __construct(
        private readonly SectionRegistry $registry,
    ) {}

    /**
     * Upsert registry definitions into cms_section_schemas (idempotent).
     *
     * @return int Number of rows written
     */
    public function sync(): int
    {
        $count = 0;

        DB::transaction(function () use (&$count) {
            foreach ($this->registry->seedRecords() as $row) {
                CmsSectionSchema::query()->updateOrCreate(
                    ['type' => $row['type'], 'version' => $row['version']],
                    [
                        'display_name' => $row['display_name'],
                        'category' => $row['category'],
                        'description' => $row['description'],
                        'config_schema' => $row['config_schema'],
                        'default_config' => $row['default_config'],
                        'layout_variants' => $row['layout_variants'],
                        'allowed_page_types' => $row['allowed_page_types'],
                        'is_active' => $row['is_active'],
                    ],
                );
                $count++;
            }
        });

        return $count;
    }
}
