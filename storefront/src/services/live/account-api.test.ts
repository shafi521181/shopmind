import { afterEach, describe, expect, it, vi } from "vitest";

const apiClient = vi.fn();
vi.mock("@/lib/api-client", () => ({
  apiClient: (...args: unknown[]) => apiClient(...args),
}));

import { liveGetAccount, liveListAddresses, liveUpdateAccount, mapLiveAddress } from "./account-api";

afterEach(() => {
  apiClient.mockReset();
});

describe("ACCOUNT-FINAL account-api", () => {
  it("loads and updates the signed-in account only", async () => {
    apiClient.mockResolvedValueOnce({
      data: { id: 9, name: "Ada", email: "ada@example.com", phone: "01710000001" },
    });
    await expect(liveGetAccount()).resolves.toMatchObject({ id: 9, email: "ada@example.com" });
    expect(apiClient).toHaveBeenCalledWith(
      expect.objectContaining({ path: "/me/account", cache: "no-store" }),
    );

    apiClient.mockResolvedValueOnce({
      data: { id: 9, name: "Ada Updated", email: "ada@example.com", phone: null },
    });
    await expect(liveUpdateAccount({ name: "Ada Updated", phone: null })).resolves.toMatchObject({
      name: "Ada Updated",
    });
    expect(apiClient).toHaveBeenCalledWith(
      expect.objectContaining({ path: "/me/account", method: "PATCH", csrf: true }),
    );
  });

  it("maps address rows for storefront forms", async () => {
    apiClient.mockResolvedValueOnce({
      data: [
        {
          id: 3,
          label: "Home",
          name: "Ada",
          phone: "01710000001",
          line1: "House 12",
          district: "Dhaka",
          division: "Dhaka",
          area: "Gulshan",
          is_default_shipping: true,
        },
      ],
    });
    const rows = await liveListAddresses();
    expect(rows[0]).toEqual(
      mapLiveAddress({
        id: 3,
        label: "Home",
        name: "Ada",
        phone: "01710000001",
        line1: "House 12",
        district: "Dhaka",
        division: "Dhaka",
        area: "Gulshan",
        is_default_shipping: true,
      }),
    );
    expect(rows[0]?.addressLine1).toBe("House 12");
    expect(rows[0]?.isDefault).toBe(true);
  });
});
