<?php

namespace App\Http\Controllers\Api\V1\Loyalty;

use App\Enums\CartStatus;
use App\Http\Controllers\Controller;
use App\Models\Cart;
use App\Models\GiftCard;
use App\Models\LoyaltyAccount;
use App\Models\Referral;
use App\Models\Setting;
use App\Models\StoreCreditAccount;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Services\Commerce\AbandonedCart\AbandonedCartRecoveryService;
use App\Services\Commerce\AbandonedCart\EmailConsentLookup;
use App\Services\Loyalty\GiftCardService;
use App\Services\Loyalty\LoyaltyService;
use App\Services\Loyalty\OrderLoyaltyService;
use App\Services\Loyalty\ReferralService;
use App\Services\Loyalty\RewardsSettings;
use App\Services\Loyalty\StoreCreditService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RewardsController extends Controller
{
    public function __construct(
        private readonly LoyaltyService $loyalty,
        private readonly GiftCardService $giftCards,
        private readonly StoreCreditService $storeCredit,
        private readonly ReferralService $referrals,
        private readonly OrderLoyaltyService $orderLoyalty,
        private readonly RewardsSettings $rewardsSettings,
        private readonly AbandonedCartRecoveryService $abandonedCartRecovery,
        private readonly EmailConsentLookup $emailConsent,
        private readonly ?AuditLogger $audit = null,
    ) {}

    public function myBalances(Request $request): JsonResponse
    {
        $user = $request->user();
        $loyalty = $this->loyalty->ensureAccount($user);
        $credit = $this->storeCredit->ensureAccount($user);
        $referrals = $this->referrals->mine($user);
        $rules = $this->rewardsSettings->all();

        return ApiResponse::data([
            'loyalty' => $loyalty,
            'store_credit' => $credit,
            'referrals' => $referrals,
            'rules' => [
                'loyalty_enabled' => $rules['loyalty_enabled'],
                'points_per_100_minor' => $rules['points_per_100_minor'],
                'max_redeem_percent_bps' => $rules['max_redeem_percent_bps'],
                'min_redeem_points' => $rules['min_redeem_points'],
                'referral_reward_points' => $rules['referral_reward_points'],
                'referral_min_order_minor' => $rules['referral_min_order_minor'],
            ],
        ]);
    }

    public function myLedger(Request $request): JsonResponse
    {
        return ApiResponse::data(
            $this->loyalty->ledgerFor($request->user(), (int) $request->input('per_page', 25))
        );
    }

    public function myReferrals(Request $request): JsonResponse
    {
        return ApiResponse::data($this->referrals->mine($request->user()));
    }

    public function quoteRedeem(Request $request): JsonResponse
    {
        $data = $request->validate([
            'subtotal_amount_minor' => ['required', 'integer', 'min:0'],
        ]);

        return ApiResponse::data(
            $this->orderLoyalty->quoteRedemption($request->user(), (int) $data['subtotal_amount_minor'])
        );
    }

    public function config(Request $request): JsonResponse
    {
        return ApiResponse::data($this->rewardsSettings->all());
    }

    public function updateConfig(Request $request): JsonResponse
    {
        $data = $request->validate([
            'loyalty_enabled' => ['sometimes', 'boolean'],
            'points_per_100_minor' => ['sometimes', 'integer', 'min:0', 'max:1000'],
            'max_redeem_percent_bps' => ['sometimes', 'integer', 'min:0', 'max:10000'],
            'min_redeem_points' => ['sometimes', 'integer', 'min:0', 'max:100000'],
            'points_expire_days' => ['sometimes', 'integer', 'min:1', 'max:3650'],
            'referral_reward_points' => ['sometimes', 'integer', 'min:0', 'max:100000'],
            'referral_min_order_minor' => ['sometimes', 'integer', 'min:0'],
        ]);

        foreach ($data as $key => $val) {
            Setting::query()->updateOrCreate(
                ['group' => 'rewards', 'key' => $key],
                ['value' => $val],
            );
        }

        $this->audit?->record('rewards.config.updated', $request->user(), null, $data, $request->user(), $request->ip());

        return $this->config($request);
    }

    public function loyaltyAccounts(Request $request): JsonResponse
    {
        $query = LoyaltyAccount::query()->with('user:id,name,email')->latest('id');
        if ($q = $request->query('q')) {
            $query->whereHas('user', fn ($u) => $u->where('name', 'like', "%{$q}%")->orWhere('email', 'like', "%{$q}%"));
        }

        $paginator = $query->paginate(min(max((int) $request->input('per_page', 25), 1), 100));
        $paginator->through(function (LoyaltyAccount $account) {
            $row = $account->toArray();
            $row['lifetime_points'] = (int) $account->lifetime_earned;
            $row['tier'] = $account->tier_code;

            return $row;
        });

        return ApiResponse::data($paginator);
    }

    public function loyaltyLedger(Request $request, LoyaltyAccount $loyaltyAccount): JsonResponse
    {
        return ApiResponse::data(
            $loyaltyAccount->ledger()->orderByDesc('id')->paginate(min(max((int) $request->input('per_page', 25), 1), 100))
        );
    }

    public function storeCreditAccounts(Request $request): JsonResponse
    {
        $query = StoreCreditAccount::query()->with('user:id,name,email')->latest('id');
        if ($q = $request->query('q')) {
            $query->whereHas('user', fn ($u) => $u->where('name', 'like', "%{$q}%")->orWhere('email', 'like', "%{$q}%"));
        }

        return ApiResponse::data($query->paginate(min(max((int) $request->input('per_page', 25), 1), 100)));
    }

    public function earn(Request $request): JsonResponse
    {
        $data = $request->validate([
            'user_id' => ['required', 'integer', 'exists:users,id'],
            'points' => ['required', 'integer', 'min:1'],
            'reference_type' => ['required', 'string', 'max:64'],
            'reference_id' => ['required', 'integer'],
            'idempotency_key' => ['nullable', 'string', 'max:128'],
        ]);

        $entry = $this->loyalty->earn(
            User::query()->findOrFail($data['user_id']),
            (int) $data['points'],
            $data['reference_type'],
            (int) $data['reference_id'],
            $data['idempotency_key'] ?? null,
        );

        return ApiResponse::data($entry, 201);
    }

    public function burn(Request $request): JsonResponse
    {
        $data = $request->validate([
            'points' => ['required', 'integer', 'min:1'],
            'reference_type' => ['required', 'string', 'max:64'],
            'reference_id' => ['required', 'integer'],
            'idempotency_key' => ['required', 'string', 'max:128'],
        ]);

        return ApiResponse::data($this->loyalty->burn(
            $request->user(),
            (int) $data['points'],
            $data['reference_type'],
            (int) $data['reference_id'],
            $data['idempotency_key'],
        ), 201);
    }

    public function issueGiftCard(Request $request): JsonResponse
    {
        $data = $request->validate([
            'amount_minor' => ['required', 'integer', 'min:1'],
            'issued_to_user_id' => ['nullable', 'integer', 'exists:users,id'],
            'expires_at' => ['nullable', 'date'],
        ]);

        $issuedTo = isset($data['issued_to_user_id'])
            ? User::query()->find($data['issued_to_user_id'])
            : null;

        $result = $this->giftCards->issue(
            (int) $data['amount_minor'],
            $issuedTo,
            $request->user(),
            isset($data['expires_at']) ? new \DateTimeImmutable($data['expires_at']) : null,
        );

        return ApiResponse::data([
            'gift_card' => $result['gift_card'],
            'plaintext_code' => $result['plaintext_code'],
            'note' => 'Plaintext code is returned once and never stored. Hash only is persisted.',
        ], 201);
    }

    public function giftCardLedger(GiftCard $giftCard): JsonResponse
    {
        return ApiResponse::data([
            'gift_card' => $giftCard,
            'entries' => $giftCard->ledger()->latest('id')->get(),
        ]);
    }

    public function deactivateGiftCard(Request $request, GiftCard $giftCard): JsonResponse
    {
        $giftCard->status = 'disabled';
        $giftCard->save();
        $this->audit?->record('rewards.gift_card.deactivated', $giftCard, null, ['status' => 'disabled'], $request->user(), $request->ip());

        return ApiResponse::data($giftCard);
    }

    public function redeemGiftCard(Request $request): JsonResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string'],
            'amount_minor' => ['required', 'integer', 'min:1'],
            'reference_type' => ['required', 'string', 'max:64'],
            'reference_id' => ['required', 'integer'],
            'idempotency_key' => ['required', 'string', 'max:128'],
        ]);

        return ApiResponse::data($this->giftCards->redeem(
            $data['code'],
            (int) $data['amount_minor'],
            $data['reference_type'],
            (int) $data['reference_id'],
            $data['idempotency_key'],
        ));
    }

    public function creditStore(Request $request): JsonResponse
    {
        $data = $request->validate([
            'user_id' => ['required', 'integer', 'exists:users,id'],
            'amount_minor' => ['required', 'integer', 'min:1'],
            'reference_type' => ['required', 'string', 'max:64'],
            'reference_id' => ['required', 'integer'],
            'idempotency_key' => ['nullable', 'string', 'max:128'],
        ]);

        return ApiResponse::data($this->storeCredit->credit(
            User::query()->findOrFail($data['user_id']),
            (int) $data['amount_minor'],
            'credit',
            $data['reference_type'],
            (int) $data['reference_id'],
            $data['idempotency_key'] ?? null,
        ), 201);
    }

    public function debitStore(Request $request): JsonResponse
    {
        $data = $request->validate([
            'amount_minor' => ['required', 'integer', 'min:1'],
            'reference_type' => ['required', 'string', 'max:64'],
            'reference_id' => ['required', 'integer'],
            'idempotency_key' => ['required', 'string', 'max:128'],
        ]);

        return ApiResponse::data($this->storeCredit->debit(
            $request->user(),
            (int) $data['amount_minor'],
            $data['reference_type'],
            (int) $data['reference_id'],
            $data['idempotency_key'],
        ), 201);
    }

    public function createReferral(Request $request): JsonResponse
    {
        return ApiResponse::data($this->referrals->createCode($request->user()), 201);
    }

    public function attachReferral(Request $request): JsonResponse
    {
        $data = $request->validate(['code' => ['required', 'string', 'max:64']]);

        return ApiResponse::data($this->referrals->attachReferee($data['code'], $request->user()));
    }

    public function indexGiftCards(Request $request): JsonResponse
    {
        $query = GiftCard::query()->with('recipient:id,name,email')->latest('id');
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }
        if ($q = $request->query('q')) {
            $query->where('code_prefix', 'like', "%{$q}%");
        }

        return ApiResponse::data($query->paginate(min(max((int) $request->input('per_page', 25), 1), 100)));
    }

    public function indexReferrals(Request $request): JsonResponse
    {
        $query = Referral::query()
            ->with(['referrer:id,name,email', 'referee:id,name,email'])
            ->latest('id');
        if ($status = $request->query('status')) {
            $query->where('reward_status', $status);
        }
        if ($q = $request->query('q')) {
            $query->where('code', 'like', "%{$q}%");
        }

        return ApiResponse::data($query->paginate(min(max((int) $request->input('per_page', 25), 1), 100)));
    }

    /** Open carts idle long enough to treat as abandoned — recovery ops only, consent-gated. */
    public function abandonedCarts(Request $request): JsonResponse
    {
        $hours = min(max((int) $request->input('idle_hours', (int) config('shopmind.abandoned_cart.idle_hours', 24)), 1), 168);
        $query = Cart::query()
            ->with(['user:id,name,email', 'items'])
            ->where('status', CartStatus::Open)
            ->where('updated_at', '<=', now()->subHours($hours))
            ->latest('updated_at');

        if ($recovery = $request->query('recovery_status')) {
            $query->where('recovery_status', $recovery);
        }

        $paginator = $query->paginate(min(max((int) $request->input('per_page', 25), 1), 100));

        $paginator->through(function (Cart $cart) {
            $subtotal = (int) $cart->items->sum(fn ($i) => ((int) $i->unit_price_amount_minor) * ((int) $i->quantity));
            [$email] = app(\App\Services\Commerce\AbandonedCart\AbandonedCartEligibilityService::class)->resolveContact($cart);

            return array_merge($cart->toArray(), [
                'subtotal_amount_minor' => $subtotal,
                'marketing_email_consent' => $this->emailConsent->latestStatus($cart->user, $email),
                'contact_email_masked' => $email ? $this->maskEmail($email) : null,
            ]);
        });

        return ApiResponse::data($paginator);
    }

    public function markAbandonedCartRecovery(Request $request, Cart $cart): JsonResponse
    {
        $result = $this->abandonedCartRecovery->queue($cart, true);

        if (! $result['queued'] && $result['reason'] === 'consent_required') {
            abort(422, 'Recovery email blocked: customer has not granted marketing_email consent.');
        }
        if (! $result['queued'] && $result['reason'] === 'no_eligible_email') {
            abort(422, 'Guest cart has no verified customer email.');
        }
        if (! $result['queued'] && $result['reason'] !== 'idempotent_replay') {
            abort(422, 'Recovery not eligible: '.($result['reason'] ?? 'unknown'));
        }

        $this->audit?->record('rewards.abandoned_cart.recovery_queued', $cart, null, [
            'attempts' => $result['cart']->recovery_attempts,
            'send_id' => $result['send']?->id,
        ], $request->user(), $request->ip());

        return ApiResponse::data($result['cart']);
    }

    private function maskEmail(string $email): string
    {
        $at = strpos($email, '@');
        if ($at === false) {
            return '***';
        }
        $local = substr($email, 0, $at);
        $domain = substr($email, $at + 1);
        $keep = max(1, min(2, strlen($local)));

        return substr($local, 0, $keep).'***@'.$domain;
    }
}
