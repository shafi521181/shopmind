<?php

namespace App\Services\Ai;

use App\Models\AiEvaluationRun;
use App\Models\AiSession;
use App\Models\AiUsageLog;
use App\Models\User;
use Illuminate\Support\Str;

class AiUsageMonitor
{
    /**
     * @param  array<string, mixed>  $meta
     */
    public function log(
        string $endpoint,
        string $provider,
        bool $isSandbox,
        string $status,
        ?AiSession $session = null,
        ?User $user = null,
        ?int $latencyMs = null,
        ?int $promptTokens = null,
        ?int $completionTokens = null,
        bool $usedFallback = false,
        bool $injectionFlagged = false,
        array $meta = [],
    ): AiUsageLog {
        return AiUsageLog::query()->create([
            'request_id' => (string) Str::uuid(),
            'ai_session_id' => $session?->id,
            'user_id' => $user?->id,
            'endpoint' => $endpoint,
            'provider' => $provider,
            'is_sandbox' => $isSandbox,
            'status' => $status,
            'latency_ms' => $latencyMs,
            'prompt_tokens' => $promptTokens,
            'completion_tokens' => $completionTokens,
            'used_catalog_fallback' => $usedFallback,
            'injection_flagged' => $injectionFlagged,
            'meta' => $meta !== [] ? $meta : null,
            'occurred_at' => now(),
        ]);
    }

    /**
     * Persist an offline evaluation summary (test datasets / CI).
     *
     * @param  array<string, mixed>  $details
     */
    public function recordEvaluation(
        string $datasetKey,
        int $total,
        int $passed,
        ?float $groundingPassRate,
        ?float $retrievalHitRate,
        array $details = [],
    ): AiEvaluationRun {
        return AiEvaluationRun::query()->create([
            'run_ref' => 'EVAL-'.strtoupper(Str::random(10)),
            'dataset_key' => $datasetKey,
            'total_cases' => $total,
            'passed_cases' => $passed,
            'grounding_pass_rate' => $groundingPassRate,
            'retrieval_hit_rate' => $retrievalHitRate,
            'details' => $details,
            'ran_at' => now(),
        ]);
    }
}
