<?php

namespace App\Services\Crm;

use App\Enums\AiReplyMode;
use App\Exceptions\DomainException;
use App\Models\AiReplySuggestion;
use App\Models\CrmConversation;
use App\Models\CrmMessage;
use App\Models\KbArticle;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Sandbox AI reply suggestions. Not a live LLM unless later wired.
 * Modes: automatic | approval_required | human_only
 */
class AiReplyService
{
    public function __construct(
        private readonly MessageService $messages,
        private readonly KnowledgeBaseService $kb,
        private readonly CrmAnalyticsService $analytics,
        private readonly ConversationAuditService $audit,
    ) {}

    public function suggest(CrmConversation $conversation, CrmMessage $inbound): ?AiReplySuggestion
    {
        $mode = AiReplyMode::tryFrom($conversation->ai_mode) ?? AiReplyMode::ApprovalRequired;

        if ($mode === AiReplyMode::HumanOnly) {
            return null;
        }

        $articles = $this->kb->search($inbound->body, 3);
        $body = $this->composeSandboxReply($inbound->body, $articles);

        $suggestion = AiReplySuggestion::query()->create([
            'suggestion_ref' => 'AIS-'.strtoupper(Str::random(10)),
            'crm_conversation_id' => $conversation->id,
            'crm_message_id' => $inbound->id,
            'suggested_body' => $body,
            'status' => 'pending',
            'mode_at_creation' => $mode->value,
            'sources' => $articles->pluck('id')->all(),
            'confidence' => $articles->isNotEmpty() ? 0.85 : 0.55,
            'is_sandbox' => (bool) config('shopmind.crm.ai_replies.sandbox', true),
        ]);

        $this->analytics->track('ai.suggestion_created', $conversation->user, $conversation, null, $conversation->channel, [
            'suggestion_ref' => $suggestion->suggestion_ref,
            'mode' => $mode->value,
            'is_sandbox' => $suggestion->is_sandbox,
        ]);

        if ($mode === AiReplyMode::Automatic) {
            // OMNI-1: never live-auto-send on social channels without explicit authorization.
            if ($this->blocksLiveAutomatic($conversation)) {
                $this->analytics->track('ai.auto_send_blocked', $conversation->user, $conversation, null, $conversation->channel, [
                    'suggestion_ref' => $suggestion->suggestion_ref,
                    'reason' => 'live_auto_replies_not_authorized',
                ]);

                return $suggestion;
            }

            $threshold = (float) config('shopmind.crm.ai_replies.max_confidence_auto_send', 0.92);
            if ((float) $suggestion->confidence >= $threshold) {
                return $this->autoSend($suggestion);
            }
        }

        return $suggestion;
    }

    private function blocksLiveAutomatic(CrmConversation $conversation): bool
    {
        $social = in_array($conversation->channel, ['whatsapp', 'messenger', 'instagram'], true);
        if (! $social) {
            return false;
        }

        return ! (bool) config('shopmind.crm.live_auto_replies_authorized', false);
    }

    public function approve(AiReplySuggestion $suggestion, User $reviewer, ?string $editedBody = null): CrmMessage
    {
        if ($suggestion->status !== 'pending') {
            throw new DomainException('Suggestion is not pending approval.', 422, 'invalid_suggestion_state');
        }

        return DB::transaction(function () use ($suggestion, $reviewer, $editedBody) {
            $body = $editedBody ?? $suggestion->suggested_body;
            $conversation = $suggestion->conversation;

            $suggestion->status = 'approved';
            $suggestion->reviewed_by = $reviewer->id;
            $suggestion->reviewed_at = now();
            $suggestion->save();

            $message = $this->messages->send(
                $conversation,
                $body,
                'outbound',
                $reviewer,
                [
                    'author_type' => 'ai',
                    'ai_reply_suggestion_id' => $suggestion->id,
                    'idempotency_key' => 'ai-approve-'.$suggestion->suggestion_ref,
                ],
            );

            $this->audit->record($conversation, 'ai_suggestion_approved', $reviewer, 'pending', 'approved', [
                'suggestion_ref' => $suggestion->suggestion_ref,
            ]);

            return $message;
        });
    }

    public function reject(AiReplySuggestion $suggestion, User $reviewer, ?string $note = null): AiReplySuggestion
    {
        if ($suggestion->status !== 'pending') {
            throw new DomainException('Suggestion is not pending approval.', 422, 'invalid_suggestion_state');
        }

        $suggestion->status = 'rejected';
        $suggestion->reviewed_by = $reviewer->id;
        $suggestion->reviewed_at = now();
        $suggestion->review_note = $note;
        $suggestion->save();

        $this->audit->record($suggestion->conversation, 'ai_suggestion_rejected', $reviewer, 'pending', 'rejected');

        return $suggestion->fresh();
    }

    private function autoSend(AiReplySuggestion $suggestion): AiReplySuggestion
    {
        $conversation = $suggestion->conversation;
        $message = $this->messages->send(
            $conversation,
            $suggestion->suggested_body,
            'outbound',
            null,
            [
                'author_type' => 'ai',
                'ai_reply_suggestion_id' => $suggestion->id,
                'idempotency_key' => 'ai-auto-'.$suggestion->suggestion_ref,
            ],
        );

        $suggestion->status = 'auto_sent';
        $suggestion->reviewed_at = now();
        $suggestion->save();

        unset($message);

        return $suggestion->fresh();
    }

    /**
     * @param  \Illuminate\Support\Collection<int, KbArticle>  $articles
     */
    private function composeSandboxReply(string $inbound, $articles): string
    {
        $label = config('shopmind.crm.ai_replies.mode_label');
        if ($articles->isEmpty()) {
            return "[{$label}]\nThanks for reaching out. An agent can help shortly if needed. (No KB match for: ".Str::limit($inbound, 80).')';
        }

        $lines = $articles->map(fn (KbArticle $a) => '- '.$a->title)->implode("\n");

        return "[{$label}]\nBased on our help center:\n{$lines}\n\nLet me know if you need a human agent.";
    }
}
