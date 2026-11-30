<?php

namespace App\Enums;

enum CmsWorkflowStatus: string
{
    case Draft = 'draft';
    case InReview = 'in_review';
    case Approved = 'approved';
    case Scheduled = 'scheduled';
    case Published = 'published';
    case Archived = 'archived';

    /**
     * @return list<string>
     */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }

    public function isPublicCandidate(): bool
    {
        return $this === self::Published || $this === self::Scheduled;
    }
}
