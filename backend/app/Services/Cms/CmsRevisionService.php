<?php

namespace App\Services\Cms;

use App\Models\CmsRevision;
use App\Models\User;

class CmsRevisionService
{
    /**
     * @param  array<string, mixed>  $snapshot
     */
    public function snapshot(
        string $type,
        int $id,
        array $snapshot,
        ?User $editor = null,
        bool $includesSections = false,
        ?string $label = null,
        ?string $changeSummary = null,
    ): CmsRevision {
        $version = (int) CmsRevision::query()
            ->where('revisable_type', $type)
            ->where('revisable_id', $id)
            ->max('version') + 1;

        return CmsRevision::query()->create([
            'revisable_type' => $type,
            'revisable_id' => $id,
            'version' => $version,
            'snapshot' => $snapshot,
            'editor_id' => $editor?->id,
            'includes_sections' => $includesSections,
            'label' => $label,
            'change_summary' => $changeSummary,
            'created_at' => now(),
        ]);
    }

    /**
     * @return list<CmsRevision>
     */
    public function history(string $type, int $id): array
    {
        return CmsRevision::query()
            ->where('revisable_type', $type)
            ->where('revisable_id', $id)
            ->orderByDesc('version')
            ->get()
            ->all();
    }

    public function find(string $type, int $id, int $version): ?CmsRevision
    {
        return CmsRevision::query()
            ->where('revisable_type', $type)
            ->where('revisable_id', $id)
            ->where('version', $version)
            ->first();
    }
}
