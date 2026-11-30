<?php

namespace App\Http\Controllers\Api\V1\Tracking;

use App\Http\Controllers\Controller;
use App\Services\Crm\ConsentService;
use App\Services\Tracking\TrackingConsentGate;
use App\Services\Tracking\TrackingDispatcher;
use App\Services\Tracking\TrackingPayloadBuilder;
use App\Services\Tracking\TrackingSettingsService;
use App\Support\ApiResponse;
use App\Support\Shopper;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicTrackingController extends Controller
{
    public function __construct(
        private readonly TrackingSettingsService $settings,
        private readonly TrackingPayloadBuilder $builder,
        private readonly TrackingDispatcher $dispatcher,
        private readonly TrackingConsentGate $consentGate,
        private readonly ConsentService $consents,
    ) {}

    public function config(): JsonResponse
    {
        return ApiResponse::data($this->settings->publicConfig());
    }

    public function recordBrowserEvent(Request $request): JsonResponse
    {
        $data = $request->validate([
            'event_name' => ['required', 'string', 'in:view_item,view_item_list,select_item,add_to_cart,begin_checkout'],
            'event_id' => ['nullable', 'string', 'max:128'],
            'event_id_seed' => ['nullable', 'string', 'max:255'],
            'currency' => ['nullable', 'string', 'size:3'],
            'value' => ['nullable', 'numeric'],
            'item_list_id' => ['nullable', 'string', 'max:64'],
            'item_list_name' => ['nullable', 'string', 'max:120'],
            'analytics_consent' => ['required', 'boolean'],
            'advertising_consent' => ['required', 'boolean'],
            'items' => ['nullable', 'array', 'max:50'],
            'items.*.item_id' => ['nullable', 'string', 'max:64'],
            'items.*.id' => ['nullable', 'string', 'max:64'],
            'items.*.item_name' => ['nullable', 'string', 'max:255'],
            'items.*.name' => ['nullable', 'string', 'max:255'],
            'items.*.quantity' => ['nullable', 'integer', 'min:1', 'max:9999'],
            'items.*.price' => ['nullable', 'numeric'],
        ]);

        $shopper = Shopper::customer($request->user());
        $snapshot = [
            'analytics' => (bool) $data['analytics_consent'],
            'advertising' => (bool) $data['advertising_consent'],
        ];

        $mapped = $this->builder->browserCatalogEvent($data['event_name'], $data);
        $logs = [];

        if ($this->settings->channelEnabled('ga4')) {
            $ok = $this->consentGate->allowsAnalytics($shopper, $snapshot);
            $logs['ga4'] = $this->dispatcher->dispatch(
                'ga4',
                $mapped['event_name'],
                $mapped['event_id'],
                ['client_id' => 'browser.ack', 'events' => [$mapped['ga4']]],
                null,
                $ok ? null : 'consent_analytics_required',
            )->only(['status', 'event_id', 'skip_reason', 'channel']);
        }

        if ($this->settings->channelEnabled('meta')) {
            $ok = $this->consentGate->allowsAdvertising($shopper, $snapshot);
            $logs['meta'] = $this->dispatcher->dispatch(
                'meta_capi',
                $mapped['meta']['event_name'],
                $mapped['event_id'],
                ['data' => [[
                    'event_name' => $mapped['meta']['event_name'],
                    'event_time' => time(),
                    'event_id' => $mapped['event_id'],
                    'action_source' => 'website',
                    'user_data' => [],
                    'custom_data' => $mapped['meta']['custom_data'],
                ]]],
                null,
                $ok ? null : 'consent_advertising_required',
            )->only(['status', 'event_id', 'skip_reason', 'channel']);
        }

        return ApiResponse::data([
            'event_id' => $mapped['event_id'],
            'browser' => [
                'ga4' => $mapped['ga4'],
                'meta' => $mapped['meta'],
            ],
            'server_ack' => $logs,
        ]);
    }

    public function updateConsent(Request $request): JsonResponse
    {
        $data = $request->validate([
            'analytics' => ['required', 'boolean'],
            'advertising' => ['required', 'boolean'],
        ]);

        $shopper = Shopper::customer($request->user());
        if ($shopper) {
            $this->consents->record($shopper, 'analytics', $data['analytics'] ? 'granted' : 'revoked', 'storefront_banner');
            $this->consents->record($shopper, 'advertising', $data['advertising'] ? 'granted' : 'revoked', 'storefront_banner');
        }

        return ApiResponse::data([
            'analytics' => (bool) $data['analytics'],
            'advertising' => (bool) $data['advertising'],
            'persisted_for_user' => (bool) $shopper,
        ]);
    }
}
