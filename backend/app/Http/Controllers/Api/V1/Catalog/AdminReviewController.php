<?php

namespace App\Http\Controllers\Api\V1\Catalog;

use App\Http\Controllers\Controller;
use App\Models\Review;
use App\Models\ReviewModerationEvent;
use App\Services\Ai\Reviews\ProductReviewSummaryService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminReviewController extends Controller
{
    public function __construct(
        private readonly ProductReviewSummaryService $reviewSummaries,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = Review::query()->latest('id');
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }
        if ($request->filled('product_id')) {
            $query->where('product_id', $request->integer('product_id'));
        }

        return ApiResponse::data($query->paginate(min(max((int) $request->input('per_page', 25), 1), 100)));
    }

    public function show(Review $review): JsonResponse
    {
        $events = ReviewModerationEvent::query()
            ->where('review_id', $review->id)
            ->latest('id')
            ->limit(50)
            ->get();

        return ApiResponse::data([
            'review' => $review,
            'moderation_events' => $events,
        ]);
    }

    public function moderate(Request $request, Review $review): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:approved,rejected,hidden,pending'],
            'note' => ['nullable', 'string', 'max:500'],
        ]);

        return DB::transaction(function () use ($review, $data, $request) {
            $from = $review->status;
            $review->update(['status' => $data['status']]);

            $event = ReviewModerationEvent::query()->create([
                'review_id' => $review->id,
                'moderator_id' => $request->user()?->id,
                'from_status' => $from,
                'to_status' => $data['status'],
                'note' => $data['note'] ?? null,
                'occurred_at' => now(),
            ]);

            if ($from !== $data['status']) {
                $this->reviewSummaries->invalidate((int) $review->product_id);
            }

            return ApiResponse::data([
                'review' => $review->fresh(),
                'event' => $event,
            ]);
        });
    }

    public function analytics(): JsonResponse
    {
        $counts = Review::query()
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        return ApiResponse::data([
            'by_status' => $counts,
            'total' => (int) $counts->sum(),
            'note' => 'Counts from review table only — no invented sentiment scores.',
        ]);
    }
}
