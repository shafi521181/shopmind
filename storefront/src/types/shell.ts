export type LocaleCode = "en" | "bn";

export type ShellCounts = {
  cartItemCount: number;
  cartSubtotalAmount: number | null;
  wishlistItemCount: number;
};

export type DisplayCurrencyCode = "BDT" | "USD" | "EUR" | "GBP";

export type ShellGuestState = {
  isAuthenticated: boolean;
  locale: LocaleCode;
  currency: DisplayCurrencyCode;
  counts: ShellCounts;
};

/** Safe guest defaults — never invent authenticated sessions. */
export const guestShellState = (): ShellGuestState => ({
  isAuthenticated: false,
  locale: "en",
  currency: "BDT",
  counts: {
    cartItemCount: 0,
    cartSubtotalAmount: null,
    wishlistItemCount: 0,
  },
});
