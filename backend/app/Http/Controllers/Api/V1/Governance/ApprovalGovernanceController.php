<?php

namespace App\Http\Controllers\Api\V1\Governance;

use App\Http\Controllers\Controller;
use App\Models\ApprovalPolicy;
use App\Models\ApprovalRequest;
use App\Services\Governance\GovernanceService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class ApprovalGovernanceController extends Controller
{
    public function __construct(
        private readonly GovernanceService $governance,
    ) {}

    public function policies(): JsonResponse
    {
        return ApiResponse::data(
            ApprovalPolicy::query()->with('steps')->orderBy('name')->get(),
        );
    }

    public function storePolicy(Request $request): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('settings.manage'), 403);

        $data = $request->validate([
            'code' => ['nullable', 'string', 'max:64', 'unique:approval_policies,code'],
            'name' => ['required', 'string', 'max:120'],
            'workflow' => ['required', 'string', 'max:64'],
            'mode' => ['required', 'in:sequential,parallel'],
            'forbid_self_approval' => ['sometimes', 'boolean'],
            'requires_step_up' => ['sometimes', 'boolean'],
            'resource_scope' => ['nullable', 'array'],
            'steps' => ['required', 'array', 'min:1'],
            'steps.*.step_order' => ['required', 'integer', 'min:1'],
            'steps.*.approver_role' => ['nullable', 'string', 'max:64'],
            'steps.*.approver_permission' => ['nullable', 'string', 'max:64'],
            'steps.*.min_approvals' => ['nullable', 'integer', 'min:1'],
        ]);

        $policy = ApprovalPolicy::query()->create([
            'code' => $data['code'] ?? Str::slug($data['workflow'].'-'.$data['name']),
            'name' => $data['name'],
            'workflow' => $data['workflow'],
            'mode' => $data['mode'],
            'forbid_self_approval' => $data['forbid_self_approval'] ?? true,
            'requires_step_up' => $data['requires_step_up'] ?? false,
            'is_active' => true,
            'resource_scope' => $data['resource_scope'] ?? null,
        ]);

        foreach ($data['steps'] as $step) {
            $policy->steps()->create([
                'step_order' => $step['step_order'],
                'approver_role' => $step['approver_role'] ?? null,
                'approver_permission' => $step['approver_permission'] ?? null,
                'min_approvals' => $step['min_approvals'] ?? 1,
            ]);
        }

        $this->governance->audit('approval.policy.create', $policy, null, $policy->only(['code', 'workflow', 'mode']), $request->user());

        return ApiResponse::data($policy->load('steps'), 201);
    }

    public function queue(Request $request): JsonResponse
    {
        $query = ApprovalRequest::query()->with(['requester:id,name', 'policy'])->latest('id');
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }
        if ($workflow = $request->query('workflow')) {
            $query->where('workflow', $workflow);
        }

        return ApiResponse::data(
            $query->paginate(min(max((int) $request->input('per_page', 25), 1), 100)),
        );
    }

    public function decide(Request $request, ApprovalRequest $approval): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('settings.manage')
            || $request->user()?->hasPermission('finance.approve')
            || $request->user()?->hasPermission('inventory.approve')
            || $request->user()?->hasPermission('promotions.approve'), 403);

        $data = $request->validate([
            'decision' => ['required', 'in:approved,rejected'],
            'notes' => ['nullable', 'string', 'max:500'],
            'step_up_confirmed' => ['sometimes', 'boolean'],
        ]);

        abort_unless($approval->status === 'pending', 422, 'Approval is not pending.');

        $policy = $approval->policy;
        if ($policy?->forbid_self_approval && $approval->requested_by === $request->user()->id) {
            abort(422, 'Self-approval is forbidden for this policy.');
        }
        if ($policy?->requires_step_up && ! ($data['step_up_confirmed'] ?? false)) {
            abort(422, 'Step-up authentication confirmation required.');
        }

        $decisions = $approval->decisions ?? [];
        $decisions[] = [
            'actor_user_id' => $request->user()->id,
            'decision' => $data['decision'],
            'notes' => $data['notes'] ?? null,
            'at' => now()->toIso8601String(),
            'step' => $approval->current_step ?? 1,
        ];

        $before = ['status' => $approval->status, 'decisions' => $approval->decisions];
        $approval->forceFill([
            'status' => $data['decision'] === 'approved' ? 'approved' : 'rejected',
            'decided_by' => $request->user()->id,
            'decided_at' => now(),
            'decisions' => $decisions,
        ])->save();

        $this->governance->audit('approval.decide', $approval, $before, [
            'status' => $approval->status,
            'decisions' => $decisions,
        ], $request->user());

        return ApiResponse::data($approval->fresh(['requester', 'policy']));
    }
}
