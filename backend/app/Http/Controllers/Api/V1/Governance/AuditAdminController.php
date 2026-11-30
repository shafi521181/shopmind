<?php

namespace App\Http\Controllers\Api\V1\Governance;

use App\Http\Controllers\Controller;
use App\Models\AuditEvent;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AuditAdminController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('audit.view'), 403);

        $query = AuditEvent::query()->with('actor:id,name,email')->latest('occurred_at');

        if ($action = $request->query('action')) {
            $query->where('action', 'like', "%{$action}%");
        }
        if ($q = $request->query('q')) {
            $query->where(function ($builder) use ($q): void {
                $builder->where('action', 'like', "%{$q}%")
                    ->orWhere('subject_type', 'like', "%{$q}%")
                    ->orWhere('subject_id', 'like', "%{$q}%");
            });
        }
        if ($subjectType = $request->query('subject_type')) {
            $query->where('subject_type', 'like', "%{$subjectType}%");
        }
        if ($actorId = $request->query('actor_user_id')) {
            $query->where('actor_user_id', $actorId);
        }
        if ($from = $request->query('from')) {
            $query->where('occurred_at', '>=', $from);
        }
        if ($to = $request->query('to')) {
            $query->where('occurred_at', '<=', $to);
        }

        $rows = $query->paginate(min(max((int) $request->input('per_page', 50), 1), 100));

        // Immutable evidence: responses are read-only projections.
        return ApiResponse::data($rows, 200, [
            'immutable' => true,
            'note' => 'Audit events are append-only evidence and cannot be edited via API.',
        ]);
    }

    public function show(Request $request, AuditEvent $auditEvent): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('audit.view'), 403);

        return ApiResponse::data($auditEvent, 200, ['immutable' => true]);
    }
}
