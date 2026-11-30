<?php

namespace App\Http\Controllers\Api\V1\Crm;

use App\Enums\AiReplyMode;
use App\Http\Controllers\Controller;
use App\Models\AiReplySuggestion;
use App\Models\CrmConversation;
use App\Models\User;
use App\Services\Crm\AiReplyService;
use App\Services\Crm\ConversationService;
use App\Services\Crm\MessageService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ConversationController extends Controller
{
    public function __construct(
        private readonly ConversationService $conversations,
        private readonly MessageService $messages,
        private readonly AiReplyService $aiReplies,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = CrmConversation::query()
            ->with(['assignee:id,name,email', 'user:id,name,email'])
            ->latest('id');

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }
        if ($channel = $request->query('channel')) {
            $query->where('channel', $channel);
        }

        return ApiResponse::data($query->paginate(25));
    }

    public function start(Request $request): JsonResponse
    {
        $data = $request->validate([
            'channel' => ['nullable', 'in:website,whatsapp,messenger,instagram,email'],
            'ai_mode' => ['nullable', 'in:automatic,approval_required,human_only'],
            'external_thread_id' => ['nullable', 'string', 'max:128'],
        ]);

        $conversation = $this->conversations->start($request->user(), $data);

        return ApiResponse::data([
            'conversation' => $conversation,
            'channel_available' => true,
            'ai_mode' => $conversation->ai_mode,
            'is_sandbox_channel' => $conversation->is_sandbox_channel,
        ], 201);
    }

    public function show(Request $request, CrmConversation $conversation): JsonResponse
    {
        if ($request->user()?->isCustomer() && (int) $conversation->user_id !== (int) $request->user()->id) {
            abort(404);
        }

        return ApiResponse::data($conversation->load([
            'messages',
            'events',
            'auditLogs',
            'aiSuggestions',
            'assignee:id,name,email',
        ]));
    }

    public function sendMessage(Request $request, CrmConversation $conversation): JsonResponse
    {
        $data = $request->validate([
            'body' => ['required', 'string'],
            'direction' => ['nullable', 'in:inbound,outbound'],
            'idempotency_key' => ['nullable', 'string', 'max:128'],
        ]);

        $user = $request->user();
        $direction = $data['direction'] ?? ($user->isStaff() ? 'outbound' : 'inbound');

        if ($user->isCustomer() && (int) $conversation->user_id !== (int) $user->id) {
            abort(404);
        }

        $message = $this->messages->send(
            $conversation,
            $data['body'],
            $direction,
            $user,
            [
                'author_type' => $user->isStaff() ? 'agent' : 'customer',
                'idempotency_key' => $data['idempotency_key'] ?? null,
            ],
        );

        $suggestion = null;
        if ($direction === 'inbound') {
            $suggestion = $this->aiReplies->suggest($conversation->fresh(), $message);
        }

        return ApiResponse::data([
            'message' => $message,
            'delivery_status' => $message->delivery_status,
            'ai_suggestion' => $suggestion,
        ], 201);
    }

    public function assign(Request $request, CrmConversation $conversation): JsonResponse
    {
        $data = $request->validate(['assigned_to' => ['required', 'integer', 'exists:users,id']]);

        return ApiResponse::data(
            $this->conversations->assign($conversation, User::query()->findOrFail($data['assigned_to']), $request->user())
        );
    }

    public function handoff(Request $request, CrmConversation $conversation): JsonResponse
    {
        $data = $request->validate([
            'handoff_to' => ['required', 'integer', 'exists:users,id'],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        return ApiResponse::data(
            $this->conversations->handoff(
                $conversation,
                User::query()->findOrFail($data['handoff_to']),
                $request->user(),
                $data['reason'] ?? null,
            )
        );
    }

    public function setAiMode(Request $request, CrmConversation $conversation): JsonResponse
    {
        $data = $request->validate([
            'ai_mode' => ['required', 'in:automatic,approval_required,human_only'],
        ]);

        return ApiResponse::data(
            $this->conversations->setAiMode($conversation, AiReplyMode::from($data['ai_mode']), $request->user())
        );
    }

    public function approveSuggestion(Request $request, AiReplySuggestion $suggestion): JsonResponse
    {
        $data = $request->validate([
            'edited_body' => ['nullable', 'string'],
        ]);

        $message = $this->aiReplies->approve($suggestion, $request->user(), $data['edited_body'] ?? null);

        return ApiResponse::data([
            'suggestion' => $suggestion->fresh(),
            'message' => $message,
        ]);
    }

    public function rejectSuggestion(Request $request, AiReplySuggestion $suggestion): JsonResponse
    {
        $data = $request->validate(['note' => ['nullable', 'string', 'max:255']]);

        return ApiResponse::data(
            $this->aiReplies->reject($suggestion, $request->user(), $data['note'] ?? null)
        );
    }
}
