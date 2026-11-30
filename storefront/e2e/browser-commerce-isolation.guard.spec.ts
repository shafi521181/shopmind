import { expect, test } from "@playwright/test";
import {
  assertCommerceIsolation,
  fetchIsolationProbe,
} from "./helpers/assertCommerceIsolation";

/**
 * STAGING-DB-1 — verifies fail-closed isolation against the current API.
 * Against shared Laragon MySQL this suite expects isolation to FAIL (safe).
 * Set PLAYWRIGHT_EXPECT_ISOLATED=1 only when a verified shopmind_staging API is up.
 */
const expectIsolated = process.env.PLAYWRIGHT_EXPECT_ISOLATED === "1";
const apiOrigin =
  process.env.PLAYWRIGHT_API_ORIGIN ??
  process.env.NEXT_PUBLIC_API_ORIGIN ??
  "http://127.0.0.1:8001";

test.describe("BROWSER-COMMERCE isolation guard", () => {
  test("server probe rejects shared / unisolated API (fail-closed)", async ({
    request,
  }) => {
    test.setTimeout(30_000);

    if (expectIsolated) {
      const { status, raw } = await fetchIsolationProbe(request, apiOrigin);
      if (status === 0) {
        test.skip(true, `Isolated API unreachable (${apiOrigin}): ${raw}`);
      }
      const probe = await assertCommerceIsolation(request, { apiOrigin });
      expect(probe.database_name).toMatch(/shopmind_staging|shopmind_browser_commerce/);
      return;
    }

    const { status, body, raw } = await fetchIsolationProbe(request, apiOrigin);

    // Unreachable / probe disabled / isolated=false are all fail-closed (mutating forbidden).
    if (status === 0 || status === 404) {
      expect(status === 0 || /isolation_probe_disabled|disabled/i.test(raw)).toBe(true);
      return;
    }

    expect(status).toBe(200);
    expect(body).not.toBeNull();
    expect(body!.isolated, "shared API must not report isolated=true").toBe(false);
    expect(body!.mutating_allowed).toBe(false);
  });

  test("mutating commerce journeys must not start without isolation", async ({
    request,
  }) => {
    if (expectIsolated) {
      const { status, raw } = await fetchIsolationProbe(request, apiOrigin);
      if (status === 0) {
        test.skip(true, `Isolated API unreachable (${apiOrigin}): ${raw}`);
      }
      await assertCommerceIsolation(request, { apiOrigin });
      return;
    }

    const { status, body } = await fetchIsolationProbe(request, apiOrigin);
    const allowed = status === 200 && body?.isolated === true;
    expect(allowed, "refusing mutating commerce without proven isolation").toBe(false);
  });
});
