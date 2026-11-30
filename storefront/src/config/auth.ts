/** Public capability flags only — never put secrets in NEXT_PUBLIC_*. */

export function mobileAuthEnabled(): boolean {
  return process.env.NEXT_PUBLIC_AUTH_MOBILE_OTP === "true";
}

export function socialLoginEnabled(): boolean {
  return process.env.NEXT_PUBLIC_AUTH_SOCIAL === "true";
}

export function loyaltySummariesEnabled(): boolean {
  return process.env.NEXT_PUBLIC_ACCOUNT_LOYALTY === "true";
}

export function wishlistCollectionsEnabled(): boolean {
  return process.env.NEXT_PUBLIC_WISHLIST_COLLECTIONS === "true";
}

/** Opaque fixture session storage — not an access/refresh token vault */
export const AUTH_SESSION_KEY = "shopmind.auth.session.v1";
/** Password verifier registry for development adapter only */
export const AUTH_USERS_KEY = "shopmind.auth.users.fixture.v1";
export const ACCOUNT_PROFILE_KEY = "shopmind.account.profile.v1";
export const ACCOUNT_ADDRESSES_KEY = "shopmind.account.addresses.v1";
export const ACCOUNT_PREFS_KEY = "shopmind.account.prefs.v1";
export const WISHLIST_GUEST_KEY = "shopmind.wishlist.guest.v1";
export const WISHLIST_USER_PREFIX = "shopmind.wishlist.user.";
export const RECENTLY_VIEWED_KEY = "shopmind.recently-viewed.v1";

export const SESSION_TTL_MS = 1000 * 60 * 60 * 8; // 8h fixture session
