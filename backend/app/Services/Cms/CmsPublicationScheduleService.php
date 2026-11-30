<?php

namespace App\Services\Cms;

use App\Enums\CmsWorkflowStatus;
use App\Exceptions\DomainException;
use App\Models\CmsArticle;
use App\Models\CmsPage;
use App\Models\CmsPublicationSchedule;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class CmsPublicationScheduleService
{
    public function __construct(
        private readonly CmsPageService $pages,
        private readonly AuditLogger $audit,
    ) {}

    /**
     * @return list<CmsPublicationSchedule>
     */
    public function listFor(string $type, int $id): array
    {
        return CmsPublicationSchedule::query()
            ->where('schedulable_type', $type)
            ->where('schedulable_id', $id)
            ->orderByDesc('scheduled_for')
            ->get()
            ->all();
    }

    public function cancel(CmsPublicationSchedule $schedule, User $actor): CmsPublicationSchedule
    {
        if ($schedule->status !== 'pending') {
            throw new DomainException('Only pending schedules can be cancelled.', 422, 'schedule_not_pending');
        }

        $schedule->status = 'cancelled';
        $schedule->processed_at = now();
        $schedule->failure_reason = 'Cancelled by user '.$actor->id;
        $schedule->save();

        if ($schedule->schedulable_type === 'page') {
            $page = CmsPage::query()->find($schedule->schedulable_id);
            $stillPending = CmsPublicationSchedule::query()
                ->where('schedulable_type', 'page')
                ->where('schedulable_id', $schedule->schedulable_id)
                ->where('status', 'pending')
                ->exists();

            if ($page && ! $stillPending) {
                $page->scheduled_publish_at = null;
                if ($page->workflow_status === CmsWorkflowStatus::Scheduled->value) {
                    $page->workflow_status = CmsWorkflowStatus::Approved->value;
                    $page->status = 'draft';
                }
                $page->updated_by = $actor->id;
                $page->bumpLockVersion();
                $page->save();
            }
        }

        $this->audit->record('cms.schedule.cancelled', $schedule, null, [], $actor);

        return $schedule->fresh();
    }

    /**
     * Idempotent due-schedule processor. Safe to run every minute.
     *
     * @return array{processed: int, failed: int, skipped: int}
     */
    public function processDue(?Carbon $now = null): array
    {
        // Compare in app DB timezone; accept explicit clock injection for tests.
        $now = ($now ?? now())->copy();
        $processed = 0;
        $failed = 0;
        $skipped = 0;

        $dueIds = CmsPublicationSchedule::query()
            ->where('status', 'pending')
            ->where('scheduled_for', '<=', $now->toDateTimeString())
            ->orderBy('scheduled_for')
            ->limit(50)
            ->pluck('id');

        foreach ($dueIds as $id) {
            $claimed = CmsPublicationSchedule::query()
                ->where('id', $id)
                ->where('status', 'pending')
                ->update(['status' => 'processing']);

            if ($claimed !== 1) {
                $skipped++;

                continue;
            }

            $schedule = CmsPublicationSchedule::query()->find($id);
            if (! $schedule) {
                $skipped++;

                continue;
            }

            try {
                DB::transaction(function () use ($schedule, $now) {
                    $this->execute($schedule, $now);
                    $schedule->status = 'done';
                    $schedule->processed_at = now();
                    $schedule->failure_reason = null;
                    $schedule->save();
                });
                $processed++;
            } catch (\Throwable $e) {
                $schedule->status = 'failed';
                $schedule->processed_at = now();
                $schedule->failure_reason = Str::limit($e->getMessage(), 500);
                $schedule->save();
                $failed++;
            }
        }

        return compact('processed', 'failed', 'skipped');
    }

    private function execute(CmsPublicationSchedule $schedule, Carbon $now): void
    {
        $actor = $schedule->created_by
            ? User::query()->find($schedule->created_by)
            : User::query()->where('staff_role', 'admin')->first();

        if (! $actor) {
            throw new DomainException('No actor available for scheduled action.', 500, 'schedule_actor_missing');
        }

        if ($schedule->schedulable_type === 'page') {
            $page = CmsPage::query()->find($schedule->schedulable_id);
            if (! $page) {
                throw new DomainException('Scheduled page missing.', 404, 'cms_page_not_found');
            }

            match ($schedule->action) {
                'publish' => $this->publishPageNow($page, $actor, $now),
                'unpublish' => $this->unpublishPage($page, $actor),
                'archive' => $this->pages->archive($page, $actor),
                default => throw new DomainException('Unknown schedule action.', 422, 'invalid_schedule_action'),
            };

            return;
        }

        if ($schedule->schedulable_type === 'article') {
            $article = CmsArticle::query()->find($schedule->schedulable_id);
            if (! $article) {
                throw new DomainException('Scheduled article missing.', 404, 'cms_article_not_found');
            }
            if ($schedule->action === 'publish') {
                $article->status = 'published';
                $article->workflow_status = CmsWorkflowStatus::Published->value;
                $article->published_at = $now;
                $article->scheduled_publish_at = null;
                $article->save();
            }

            return;
        }

        throw new DomainException('Unknown schedulable type.', 422, 'invalid_schedulable');
    }

    private function publishPageNow(CmsPage $page, User $actor, Carbon $now): void
    {
        // Allow scheduled rows to publish even if still in scheduled workflow.
        if ($page->workflow_status === CmsWorkflowStatus::Scheduled->value) {
            $page->workflow_status = CmsWorkflowStatus::Approved->value;
            $page->scheduled_publish_at = null;
            $page->save();
        }

        // Null publish_at forces immediate promotion (already due — do not re-schedule).
        $published = $this->pages->publish($page->fresh(), $actor, null);
        if ($published->published_at === null || $published->published_at->gt($now)) {
            $published->published_at = $now;
            $published->save();
        }
    }

    private function unpublishPage(CmsPage $page, User $actor): void
    {
        $page->status = 'draft';
        $page->workflow_status = CmsWorkflowStatus::Draft->value;
        $page->updated_by = $actor->id;
        $page->bumpLockVersion();
        $page->save();
    }
}
