<?php

namespace App\Services\Crm;

use App\Models\Address;
use App\Models\CrmConversation;
use App\Models\CustomerNote;
use App\Models\Order;
use App\Models\ProductReturn;
use App\Models\SupportTicket;
use App\Models\User;
use App\Models\CustomerSegmentMember;

class Customer360Service
{
    public function __construct(
        private readonly CustomerProfileService $profiles,
        private readonly ConsentService $consent,
    ) {}

    /**
     * Aggregate customer view for staff with crm.view / users.view.
     *
     * @return array<string, mixed>
     */
    public function aggregate(User $customer): array
    {
        if (! $customer->isCustomer()) {
            // Still allow staff lookup of any user with a profile for VIP B2B later; gate at controller.
        }

        $profile = $this->profiles->ensure($customer);

        $orders = Order::query()
            ->where('user_id', $customer->id)
            ->latest('id')
            ->limit(20)
            ->get(['id', 'order_number', 'status', 'payment_status', 'fulfillment_status', 'total_amount_minor', 'currency_code', 'placed_at']);

        $tickets = SupportTicket::query()
            ->where('user_id', $customer->id)
            ->latest('id')
            ->limit(20)
            ->get(['id', 'ticket_number', 'subject', 'status', 'priority', 'channel', 'assigned_to', 'created_at']);

        $conversations = CrmConversation::query()
            ->where('user_id', $customer->id)
            ->latest('id')
            ->limit(20)
            ->get(['id', 'conversation_ref', 'channel', 'status', 'ai_mode', 'assigned_to', 'last_message_at']);

        $returns = ProductReturn::query()
            ->where('user_id', $customer->id)
            ->latest('id')
            ->limit(10)
            ->get(['id', 'return_number', 'status', 'reason_code', 'requested_at']);

        $segments = CustomerSegmentMember::query()
            ->where('user_id', $customer->id)
            ->with('segment:id,code,name')
            ->get()
            ->pluck('segment');

        return [
            'user' => [
                'id' => $customer->id,
                'name' => $customer->name,
                'email' => $customer->email,
                'phone' => $customer->phone ?? null,
                'status' => $customer->status ?? null,
            ],
            'profile' => $profile,
            'consents' => $this->consent->preferences($customer),
            'addresses' => Address::query()->where('user_id', $customer->id)->get(),
            'orders' => $orders,
            'order_stats' => [
                'count' => Order::query()->where('user_id', $customer->id)->count(),
                'lifetime_spend_minor' => (int) Order::query()->where('user_id', $customer->id)->sum('total_amount_minor'),
            ],
            'tickets' => $tickets,
            'conversations' => $conversations,
            'returns' => $returns,
            'segments' => $segments,
            'notes' => CustomerNote::query()
                ->where('user_id', $customer->id)
                ->with('author:id,name')
                ->latest('id')
                ->limit(30)
                ->get()
                ->map(fn (CustomerNote $n) => [
                    'id' => $n->id,
                    'note' => $n->note,
                    'is_pinned' => (bool) $n->is_pinned,
                    'author' => $n->author ? ['id' => $n->author->id, 'name' => $n->author->name] : null,
                    'created_at' => optional($n->created_at)?->toIso8601String(),
                ])
                ->values(),
        ];
    }
}
