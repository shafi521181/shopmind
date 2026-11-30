import { apiClient, type ApiData } from "@/services/api-client";

export type Campaign = {
  id: number;
  name: string;
  slug?: string | null;
  status: string;
  summary?: string | null;
  starts_at?: string | null;
  ends_at?: string | null;
  is_flash_sale?: boolean;
  allow_coupon_stacking?: boolean;
  eligibility?: Record<string, unknown> | null;
  rules?: CampaignRule[];
};

export type CampaignRule = {
  id: number;
  type: string;
  config?: Record<string, unknown>;
  priority?: number;
  code?: string | null;
};

export type Coupon = {
  id: number;
  code: string;
  status: string;
  discount_type: string;
  discount_value: number;
  campaign_id?: number | null;
  campaign?: { id: number; name: string; status: string } | null;
  min_subtotal_amount_minor?: number | null;
  max_discount_amount_minor?: number | null;
  max_redemptions?: number | null;
  max_redemptions_per_user?: number | null;
  redemption_count?: number;
  stackable?: boolean;
  requires_approval?: boolean;
  starts_at?: string | null;
  ends_at?: string | null;
  eligibility?: Record<string, unknown> | null;
  redemptions?: Array<Record<string, unknown>>;
};

export type GiftCard = {
  id: number;
  code_prefix?: string | null;
  status: string;
  balance_amount_minor?: number;
  initial_amount_minor?: number;
  issued_to_user_id?: number | null;
  recipient?: { id: number; name?: string; email?: string } | null;
  expires_at?: string | null;
  created_at?: string | null;
};

export type ReferralRow = {
  id: number;
  code?: string;
  referrer_user_id?: number;
  referee_user_id?: number | null;
  referrer?: { id: number; name?: string; email?: string } | null;
  referee?: { id: number; name?: string; email?: string } | null;
  reward_status?: string;
  status?: string;
  reward_points?: number;
  created_at?: string | null;
};

export type AbandonedCart = {
  id: number;
  user_id?: number | null;
  status?: string;
  recovery_status?: string;
  recovery_attempts?: number;
  last_recovery_sent_at?: string | null;
  recovered_at?: string | null;
  subtotal_amount_minor?: number;
  marketing_email_consent?: string;
  updated_at?: string;
  user?: { id: number; name?: string; email?: string } | null;
  items?: Array<{ id?: number; quantity?: number; unit_price_amount_minor?: number }>;
};

export type RewardsConfig = {
  loyalty_enabled: boolean;
  points_per_100_minor: number;
  max_redeem_percent_bps: number;
  min_redeem_points: number;
  points_expire_days: number;
  referral_reward_points: number;
  referral_min_order_minor: number;
};

export type LoyaltyAccountRow = {
  id: number;
  user_id: number;
  points_balance: number;
  lifetime_points: number;
  tier?: string | null;
  user?: { id: number; name?: string; email?: string } | null;
};

export type StoreCreditAccountRow = {
  id: number;
  user_id: number;
  balance_amount_minor: number;
  currency_code?: string;
  user?: { id: number; name?: string; email?: string } | null;
};

export async function listCampaigns(
  params?: Record<string, string>,
  options?: { signal?: AbortSignal },
) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<Campaign[]>>({
    path: `/staff/promotions/campaigns${qs ? `?${qs}` : ""}`,
    signal: options?.signal,
  });
}

export async function getCampaign(id: number | string) {
  return apiClient<ApiData<Campaign>>({ path: `/staff/promotions/campaigns/${id}` });
}

export async function createCampaign(body: Record<string, unknown>) {
  return apiClient<ApiData<Campaign>>({
    path: "/staff/promotions/campaigns",
    method: "POST",
    body,
  });
}

export async function updateCampaign(id: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<Campaign>>({
    path: `/staff/promotions/campaigns/${id}`,
    method: "PATCH",
    body,
  });
}

export async function pauseCampaign(id: number | string) {
  return apiClient<ApiData<Campaign>>({
    path: `/staff/promotions/campaigns/${id}/pause`,
    method: "POST",
    body: {},
  });
}

export async function addCampaignRule(id: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<CampaignRule>>({
    path: `/staff/promotions/campaigns/${id}/rules`,
    method: "POST",
    body,
  });
}

export async function submitCampaign(id: number | string) {
  return apiClient<ApiData<Campaign>>({
    path: `/staff/promotions/campaigns/${id}/submit`,
    method: "POST",
    body: {},
  });
}

export async function approveCampaign(id: number | string) {
  return apiClient<ApiData<Campaign>>({
    path: `/staff/promotions/campaigns/${id}/approve`,
    method: "POST",
    body: {},
  });
}

export async function activateCampaign(id: number | string) {
  return apiClient<ApiData<Campaign>>({
    path: `/staff/promotions/campaigns/${id}/activate`,
    method: "POST",
    body: {},
  });
}

export async function listCoupons(
  params?: Record<string, string>,
  options?: { signal?: AbortSignal },
) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<Coupon[]>>({
    path: `/staff/promotions/coupons${qs ? `?${qs}` : ""}`,
    signal: options?.signal,
  });
}

export async function getCoupon(id: number | string) {
  return apiClient<ApiData<Coupon>>({ path: `/staff/promotions/coupons/${id}` });
}

export async function createCoupon(body: Record<string, unknown>) {
  return apiClient<ApiData<Coupon>>({
    path: "/staff/promotions/coupons",
    method: "POST",
    body,
  });
}

export async function updateCoupon(id: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<Coupon>>({
    path: `/staff/promotions/coupons/${id}`,
    method: "PATCH",
    body,
  });
}

export async function toggleCoupon(id: number | string, enabled: boolean) {
  return apiClient<ApiData<Coupon>>({
    path: `/staff/promotions/coupons/${id}/toggle`,
    method: "POST",
    body: { enabled },
  });
}

export async function bulkCouponStatus(ids: number[], enabled: boolean) {
  return apiClient<ApiData<{ updated: number; failed: unknown[] }>>({
    path: "/staff/promotions/coupons/bulk-status",
    method: "POST",
    body: { ids, enabled },
  });
}

export async function approveCoupon(id: number | string) {
  return apiClient<ApiData<Coupon>>({
    path: `/staff/promotions/coupons/${id}/approve`,
    method: "POST",
    body: {},
  });
}

export async function reversePromotion(orderNumber: string, amountMinor: number) {
  return apiClient<ApiData<unknown>>({
    path: "/staff/promotions/reverse",
    method: "POST",
    body: { order_number: orderNumber, amount_minor: amountMinor },
  });
}

export async function quotePromotion(body: Record<string, unknown>) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: "/promotions/quote",
    method: "POST",
    body,
  });
}

export async function earnLoyalty(body: Record<string, unknown>) {
  return apiClient<ApiData<unknown>>({
    path: "/staff/rewards/loyalty/earn",
    method: "POST",
    body,
  });
}

export async function creditStore(body: Record<string, unknown>) {
  return apiClient<ApiData<unknown>>({
    path: "/staff/rewards/store-credit",
    method: "POST",
    body,
  });
}

export async function listGiftCards(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<GiftCard[]>>({
    path: `/staff/rewards/gift-cards${qs ? `?${qs}` : ""}`,
  });
}

export async function issueGiftCard(body: Record<string, unknown>) {
  return apiClient<ApiData<{ gift_card: GiftCard; plaintext_code: string; note?: string }>>({
    path: "/staff/rewards/gift-cards",
    method: "POST",
    body,
  });
}

export async function listReferrals(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<ReferralRow[]>>({ path: `/staff/rewards/referrals${qs ? `?${qs}` : ""}` });
}

export async function listAbandonedCarts(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<AbandonedCart[]>>({
    path: `/staff/rewards/abandoned-carts${qs ? `?${qs}` : ""}`,
  });
}

export async function markAbandonedCartRecovery(cartId: number | string) {
  return apiClient<ApiData<AbandonedCart>>({
    path: `/staff/rewards/abandoned-carts/${cartId}/recovery`,
    method: "POST",
    body: {},
  });
}

export type AbandonedCartReadiness = {
  enabled: boolean;
  transport: string;
  transport_is_mock: boolean;
  delivery_status: string;
  accuracy_status: string;
  idle_hours: number;
  max_attempts: number;
  smtp_host_configured: boolean;
  live_sends_authorized: boolean;
  stats?: {
    queued?: number;
    sent?: number;
    failed?: number;
    suppressed?: number;
    carts_recovered?: number;
  };
  ops_notes?: string[];
};

export async function getAbandonedCartSettings() {
  return apiClient<ApiData<AbandonedCartReadiness>>({
    path: "/staff/rewards/abandoned-carts/settings",
  });
}

export async function getGiftCardLedger(giftCardId: number | string) {
  return apiClient<ApiData<{ gift_card: GiftCard; entries: Array<Record<string, unknown>> }>>({
    path: `/staff/rewards/gift-cards/${giftCardId}/ledger`,
  });
}

export async function deactivateGiftCard(giftCardId: number | string) {
  return apiClient<ApiData<GiftCard>>({
    path: `/staff/rewards/gift-cards/${giftCardId}/deactivate`,
    method: "POST",
    body: {},
  });
}

export async function getRewardsConfig() {
  return apiClient<ApiData<RewardsConfig>>({ path: "/staff/rewards/config" });
}

export async function updateRewardsConfig(body: Partial<RewardsConfig>) {
  return apiClient<ApiData<RewardsConfig>>({
    path: "/staff/rewards/config",
    method: "PATCH",
    body,
  });
}

export async function listLoyaltyAccounts(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<LoyaltyAccountRow[]>>({
    path: `/staff/rewards/loyalty/accounts${qs ? `?${qs}` : ""}`,
  });
}

export async function listStoreCreditAccounts(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<StoreCreditAccountRow[]>>({
    path: `/staff/rewards/store-credit/accounts${qs ? `?${qs}` : ""}`,
  });
}
