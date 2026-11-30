<?php

namespace App\Http\Controllers\Api\V1\Crm;

use App\Http\Controllers\Controller;
use App\Models\SupportTicket;
use App\Models\User;
use App\Services\Crm\TicketService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TicketController extends Controller
{
    public function __construct(
        private readonly TicketService $tickets,
    ) {}

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'subject' => ['required', 'string', 'max:200'],
            'body' => ['required', 'string'],
            'channel' => ['nullable', 'string', 'max:32'],
            'priority' => ['nullable', 'in:low,normal,high,urgent'],
            'category' => ['nullable', 'string', 'max:64'],
            'order_id' => ['nullable', 'integer', 'exists:orders,id'],
        ]);

        $ticket = $this->tickets->create($request->user(), $data);

        return ApiResponse::data($ticket, 201);
    }

    public function index(Request $request): JsonResponse
    {
        $query = SupportTicket::query()->with(['assignee:id,name,email'])->latest('id');

        if ($request->user()?->isCustomer()) {
            $query->where('user_id', $request->user()->id);
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        return ApiResponse::data($query->paginate(25));
    }

    public function show(Request $request, SupportTicket $ticket): JsonResponse
    {
        if ($request->user()?->isCustomer() && (int) $ticket->user_id !== (int) $request->user()->id) {
            abort(404);
        }

        return ApiResponse::data($ticket->load(['messages', 'assignee', 'escalationAssignee']));
    }

    public function assign(Request $request, SupportTicket $ticket): JsonResponse
    {
        $data = $request->validate([
            'assigned_to' => ['required', 'integer', 'exists:users,id'],
        ]);

        return ApiResponse::data(
            $this->tickets->assign($ticket, User::query()->findOrFail($data['assigned_to']), $request->user())
        );
    }

    public function escalate(Request $request, SupportTicket $ticket): JsonResponse
    {
        $data = $request->validate([
            'escalated_to' => ['required', 'integer', 'exists:users,id'],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        return ApiResponse::data(
            $this->tickets->escalate(
                $ticket,
                User::query()->findOrFail($data['escalated_to']),
                $request->user(),
                $data['reason'] ?? null,
            )
        );
    }

    public function reply(Request $request, SupportTicket $ticket): JsonResponse
    {
        $data = $request->validate([
            'body' => ['required', 'string'],
            'is_internal' => ['nullable', 'boolean'],
        ]);

        $authorType = $request->user()->isStaff() ? 'staff' : 'customer';
        if ($request->user()->isCustomer() && (int) $ticket->user_id !== (int) $request->user()->id) {
            abort(404);
        }

        $message = $this->tickets->addMessage(
            $ticket,
            $request->user(),
            $data['body'],
            $authorType,
            (bool) ($data['is_internal'] ?? false) && $request->user()->isStaff(),
        );

        return ApiResponse::data($message, 201);
    }

    public function resolve(Request $request, SupportTicket $ticket): JsonResponse
    {
        return ApiResponse::data($this->tickets->resolve($ticket, $request->user()));
    }

    public function close(Request $request, SupportTicket $ticket): JsonResponse
    {
        return ApiResponse::data($this->tickets->close($ticket, $request->user()));
    }
}
