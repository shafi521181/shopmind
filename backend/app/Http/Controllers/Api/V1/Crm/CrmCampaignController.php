<?php

namespace App\Http\Controllers\Api\V1\Crm;

use App\Http\Controllers\Controller;
use App\Models\CrmCampaign;
use App\Services\Crm\CrmCampaignAudienceService;
use App\Services\Crm\CrmCampaignService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CrmCampaignController extends Controller
{
    public function __construct(
        private readonly CrmCampaignService $campaigns,
        private readonly CrmCampaignAudienceService $audience,
    ) {}

    public function index(): JsonResponse
    {
        return ApiResponse::data(
            CrmCampaign::query()->with('segment:id,name,code')->latest('id')->limit(100)->get()
        );
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'subject' => ['required', 'string', 'max:200'],
            'body_text' => ['required', 'string', 'max:20000'],
            'customer_segment_id' => ['nullable', 'integer', 'exists:customer_segments,id'],
            'scheduled_at' => ['nullable', 'date', 'after:now'],
            'consent_purpose' => ['nullable', 'string', 'max:64'],
        ]);

        $campaign = $this->campaigns->create($data, $request->user());

        return ApiResponse::data($campaign, 201);
    }

    public function show(CrmCampaign $campaign): JsonResponse
    {
        return ApiResponse::data($campaign->load('segment:id,name,code'));
    }

    public function preview(CrmCampaign $campaign): JsonResponse
    {
        return ApiResponse::data($this->audience->preview($campaign));
    }

    public function readiness(CrmCampaign $campaign): JsonResponse
    {
        $preview = $this->audience->preview($campaign);
        $report = $this->campaigns->deliveryReport($campaign);

        return ApiResponse::data([
            'campaign_id' => $campaign->id,
            'status' => $campaign->status,
            'can_activate' => in_array($campaign->status, ['draft', 'scheduled', 'paused'], true)
                && ($campaign->status !== 'scheduled' || ! $campaign->scheduled_at || ! $campaign->scheduled_at->isFuture()),
            'audience' => $preview,
            'delivery' => $report,
            'rbac' => [
                'activate_requires' => 'crm.manage',
                'view_requires' => 'crm.view',
            ],
        ]);
    }

    public function report(CrmCampaign $campaign): JsonResponse
    {
        return ApiResponse::data($this->campaigns->deliveryReport($campaign));
    }

    public function schedule(Request $request, CrmCampaign $campaign): JsonResponse
    {
        $data = $request->validate([
            'scheduled_at' => ['required', 'date', 'after:now'],
        ]);

        return ApiResponse::data(
            $this->campaigns->schedule($campaign, new \DateTimeImmutable($data['scheduled_at']))
        );
    }

    public function activate(CrmCampaign $campaign): JsonResponse
    {
        return ApiResponse::data($this->campaigns->activate($campaign));
    }

    public function pause(CrmCampaign $campaign): JsonResponse
    {
        return ApiResponse::data($this->campaigns->pause($campaign));
    }

    public function resume(CrmCampaign $campaign): JsonResponse
    {
        return ApiResponse::data($this->campaigns->resume($campaign));
    }
}
