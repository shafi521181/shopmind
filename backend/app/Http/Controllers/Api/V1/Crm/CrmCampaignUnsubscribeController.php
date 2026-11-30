<?php

namespace App\Http\Controllers\Api\V1\Crm;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\Crm\CrmCampaignService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CrmCampaignUnsubscribeController extends Controller
{
    public function __construct(private readonly CrmCampaignService $campaigns) {}

    public function __invoke(Request $request): JsonResponse
    {
        if (! $request->hasValidSignature()) {
            abort(403, 'Invalid or expired unsubscribe link.');
        }

        $data = $request->validate([
            'user' => ['required', 'integer', 'exists:users,id'],
            'purpose' => ['required', 'string', 'max:64'],
            'campaign' => ['nullable', 'integer'],
        ]);

        $user = User::query()->findOrFail($data['user']);
        $this->campaigns->unsubscribe(
            $user,
            $data['purpose'],
            isset($data['campaign']) ? (int) $data['campaign'] : null,
            'unsubscribe_link',
        );

        return ApiResponse::data([
            'unsubscribed' => true,
            'purpose' => $data['purpose'],
            'note' => 'Consent revoked and suppression recorded. Pending campaign sends will be blocked.',
        ]);
    }
}
