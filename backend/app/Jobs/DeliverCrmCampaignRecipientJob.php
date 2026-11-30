<?php

namespace App\Jobs;

use App\Services\Crm\CrmCampaignService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldBeUnique;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class DeliverCrmCampaignRecipientJob implements ShouldBeUnique, ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries;

    public int $uniqueFor = 3600;

    public function __construct(public readonly int $recipientId)
    {
        $this->tries = (int) config('shopmind.crm.campaigns.max_attempts', 3);
    }

    public function uniqueId(): string
    {
        return 'crm-campaign-recipient-'.$this->recipientId;
    }

    public function backoff(): array
    {
        return config('shopmind.crm.campaigns.retry_backoff_seconds', [30, 120, 300]);
    }

    public function handle(CrmCampaignService $campaigns): void
    {
        $campaigns->deliverRecipient($this->recipientId);
    }
}
