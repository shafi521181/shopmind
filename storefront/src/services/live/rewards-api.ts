import { apiClient, type ApiData } from "@/lib/api-client";

export type LoyaltyAccount = {
  id: number;
  user_id: number;
  points_balance: number;
  lifetime_earned?: number;
  lifetime_burned?: number;
  tier_code?: string;
  status?: string;
};

export type ReferralRow = {
  id: number;
  code: string;
  status: string;
  reward_status: string;
  reward_points: number;
  referee_user_id?: number | null;
  qualified_at?: string | null;
};

export type LoyaltyLedgerEntry = {
  id: number;
  entry_ref: string;
  type: string;
  points_delta: number;
  points_balance_after: number;
  reference_type?: string | null;
  reference_id?: number | null;
  occurred_at: string;
};

export type RewardsBalancePayload = {
  loyalty: LoyaltyAccount;
  store_credit?: { balance_amount_minor?: number; currency_code?: string };
  referrals?: ReferralRow[];
  rules?: {
    loyalty_enabled: boolean;
    points_per_100_minor: number;
    max_redeem_percent_bps: number;
    min_redeem_points: number;
    referral_reward_points: number;
    referral_min_order_minor: number;
  };
};

export async function liveRewardsBalance() {
  return apiClient<ApiData<RewardsBalancePayload>>({
    path: "/me/rewards",
    cache: "no-store",
  });
}

export async function liveLoyaltyLedger(page = 1) {
  return apiClient<ApiData<{ data?: LoyaltyLedgerEntry[] } | LoyaltyLedgerEntry[]>>({
    path: `/me/rewards/loyalty/ledger?page=${page}`,
    cache: "no-store",
  });
}

export async function liveCreateReferral() {
  return apiClient<ApiData<ReferralRow>>({
    path: "/me/rewards/referrals",
    method: "POST",
    cache: "no-store",
  });
}

export async function liveAttachReferral(code: string) {
  return apiClient<ApiData<ReferralRow>>({
    path: "/me/rewards/referrals/attach",
    method: "POST",
    body: { code },
    cache: "no-store",
  });
}

export async function liveLoyaltyQuote(subtotalAmountMinor: number) {
  return apiClient<
    ApiData<{
      enabled: boolean;
      available: number;
      max_redeemable: number;
      min_redeem: number;
      points_per_100_minor: number;
    }>
  >({
    path: "/me/rewards/loyalty/quote",
    method: "POST",
    csrf: true,
    body: { subtotal_amount_minor: subtotalAmountMinor },
    cache: "no-store",
  });
}
