import { expect, type APIRequestContext } from "@playwright/test";

/**
 * STAGING-DB-1 — fail-closed guard for mutating commerce Playwright journeys.
 * Calls the API isolation probe (server-authoritative). Frontend env alone cannot bypass.
 */
export type IsolationProbe = {
  isolated: boolean;
  mutating_allowed: boolean;
  database_name: string;
  database_forbidden: boolean;
  live_flags_disabled: boolean;
  reasons: string[];
};

const FORBIDDEN_DB = [/shopmind\s*ai/i, /^shopmind$/i, /^production$/i, /^prod$/i];
const ALLOWED_DB = ["shopmind_staging", "shopmind_browser_commerce"];

function apiOriginFromEnv(): string {
  const fromPublic =
    process.env.PLAYWRIGHT_API_ORIGIN ??
    process.env.NEXT_PUBLIC_API_ORIGIN ??
    "";
  if (!fromPublic) {
    throw new Error(
      "PLAYWRIGHT_API_ORIGIN (or NEXT_PUBLIC_API_ORIGIN) is required for commerce isolation.",
    );
  }
  const origin = fromPublic.replace(/\/$/, "");
  // Shared Laragon/dev API ports must never be used for mutating commerce E2E.
  if (/:(8001|8000)\b/.test(origin)) {
    throw new Error(
      `Refusing shared development API origin ${origin}. Use http://127.0.0.1:8011.`,
    );
  }
  return origin;
}

export async function fetchIsolationProbe(
  request: APIRequestContext,
  apiOrigin = apiOriginFromEnv(),
): Promise<{ status: number; body: IsolationProbe | null; raw: string }> {
  const url = `${apiOrigin}/api/v1/testing/isolation-probe`;
  try {
    const res = await request.get(url, { failOnStatusCode: false });
    const raw = await res.text();
    let body: IsolationProbe | null = null;
    try {
      const json = JSON.parse(raw) as { data?: IsolationProbe };
      body = json.data ?? null;
    } catch {
      body = null;
    }
    return { status: res.status(), body, raw };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    // Treat unreachable API as fail-closed (not isolated).
    return {
      status: 0,
      body: null,
      raw: `connection_failed: ${msg}`,
    };
  }
}

export async function assertCommerceIsolation(
  request: APIRequestContext,
  options?: { apiOrigin?: string },
): Promise<IsolationProbe> {
  const apiOrigin = options?.apiOrigin ?? apiOriginFromEnv();
  const { status, body, raw } = await fetchIsolationProbe(request, apiOrigin);

  expect(status, `isolation probe HTTP ${status}: ${raw.slice(0, 300)}`).toBe(200);
  expect(body, "isolation probe missing data").not.toBeNull();

  const probe = body as IsolationProbe;
  expect(probe.isolated, `not isolated: ${(probe.reasons ?? []).join(",")}`).toBe(true);
  expect(probe.mutating_allowed).toBe(true);
  expect(probe.database_forbidden).toBe(false);
  expect(probe.live_flags_disabled).toBe(true);
  expect(ALLOWED_DB.includes(probe.database_name)).toBe(true);
  for (const re of FORBIDDEN_DB) {
    expect(re.test(probe.database_name)).toBe(false);
  }
  expect(raw.toLowerCase()).not.toContain("password");
  expect(raw.toLowerCase()).not.toContain("secret");

  return probe;
}
