import { apiClient, type ApiData } from "@/lib/api-client";
import type { SavedAddress } from "@/types/account";

export type LiveAccountPayload = {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  type?: string;
  profile?: {
    display_name?: string | null;
    locale?: string | null;
    preferred_currency?: string | null;
  };
};

export type LiveAddressRow = {
  id: number;
  label?: string | null;
  name: string;
  phone: string;
  line1: string;
  line2?: string | null;
  area?: string | null;
  district: string;
  division: string;
  postal_code?: string | null;
  country_code?: string | null;
  is_default_shipping?: boolean;
  is_default_billing?: boolean;
};

export function mapLiveAddress(row: LiveAddressRow): SavedAddress {
  return {
    id: String(row.id),
    label: row.label || "Address",
    name: row.name,
    phone: row.phone,
    addressLine1: row.line1,
    addressLine2: row.line2 ?? undefined,
    area: row.area || "",
    district: row.district,
    division: row.division,
    isDefault: Boolean(row.is_default_shipping),
  };
}

export async function liveGetAccount(): Promise<LiveAccountPayload> {
  const res = await apiClient<ApiData<LiveAccountPayload>>({
    path: "/me/account",
    cache: "no-store",
  });
  return res.data;
}

export async function liveUpdateAccount(body: {
  name?: string;
  phone?: string | null;
  display_name?: string | null;
}): Promise<LiveAccountPayload> {
  const res = await apiClient<ApiData<LiveAccountPayload>>({
    path: "/me/account",
    method: "PATCH",
    csrf: true,
    body,
  });
  return res.data;
}

export async function liveListAddresses(): Promise<SavedAddress[]> {
  const res = await apiClient<ApiData<LiveAddressRow[]>>({
    path: "/me/addresses",
    cache: "no-store",
  });
  return (res.data ?? []).map(mapLiveAddress);
}

export async function liveCreateAddress(input: SavedAddress): Promise<SavedAddress> {
  const res = await apiClient<ApiData<LiveAddressRow>>({
    path: "/me/addresses",
    method: "POST",
    csrf: true,
    body: {
      label: input.label,
      name: input.name,
      phone: input.phone,
      line1: input.addressLine1,
      line2: input.addressLine2 ?? null,
      area: input.area || null,
      district: input.district,
      division: input.division,
      country_code: "BD",
      is_default_shipping: input.isDefault,
    },
  });
  return mapLiveAddress(res.data);
}

export async function liveDeleteAddress(addressId: string): Promise<void> {
  await apiClient({
    path: `/me/addresses/${encodeURIComponent(addressId)}`,
    method: "DELETE",
    csrf: true,
  });
}

export type LiveConsentMap = Record<string, { status?: string } | string | boolean | null>;

export async function liveGetConsents(): Promise<LiveConsentMap> {
  const res = await apiClient<ApiData<LiveConsentMap>>({
    path: "/me/crm/consents",
    cache: "no-store",
  });
  return res.data ?? {};
}

export async function liveUpdateConsent(purpose: string, granted: boolean): Promise<void> {
  await apiClient({
    path: "/me/crm/consents",
    method: "POST",
    csrf: true,
    body: {
      purpose,
      status: granted ? "granted" : "revoked",
    },
  });
}
