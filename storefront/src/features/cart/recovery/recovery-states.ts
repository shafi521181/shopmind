export type RecoveryFailureCode =
  | "recovery_token_invalid"
  | "recovery_token_expired"
  | "recovery_token_used"
  | "recovery_token_revoked"
  | "recovery_cart_converted"
  | "recovery_cart_unavailable"
  | "recovery_cart_empty"
  | "recovery_cart_forbidden"
  | "missing_token"
  | "network"
  | "unknown";

export type RecoveryUiPhase =
  | "loading"
  | "confirm_merge"
  | "success"
  | "partial"
  | "empty"
  | "error";

export function classifyRecoveryError(code?: string | null, status?: number): RecoveryFailureCode {
  if (code && code.startsWith("recovery_")) {
    return code as RecoveryFailureCode;
  }
  if (status === 410) return "recovery_token_expired";
  if (status === 403) return "recovery_cart_forbidden";
  if (status === 0) return "network";
  return "unknown";
}

export function recoveryErrorCopy(code: RecoveryFailureCode): { title: string; body: string } {
  switch (code) {
    case "missing_token":
      return {
        title: "Missing recovery link",
        body: "Open the link from your email to restore your bag.",
      };
    case "recovery_token_expired":
      return {
        title: "Link expired",
        body: "This recovery link has expired. Add items again from the shop when you are ready.",
      };
    case "recovery_token_used":
      return {
        title: "Link already used",
        body: "This recovery link was already used. Check your shopping bag or continue shopping.",
      };
    case "recovery_token_revoked":
      return {
        title: "Link no longer valid",
        body: "This recovery link was cancelled because the bag changed or was checked out.",
      };
    case "recovery_cart_converted":
      return {
        title: "Already checked out",
        body: "This bag was already converted to an order. Track it from your account if you placed it.",
      };
    case "recovery_cart_unavailable":
      return {
        title: "Bag unavailable",
        body: "This saved bag is no longer available to restore.",
      };
    case "recovery_cart_empty":
      return {
        title: "Nothing left to restore",
        body: "Items from this bag are no longer available. Browse the shop for current products.",
      };
    case "recovery_cart_forbidden":
      return {
        title: "Wrong account",
        body: "This recovery link belongs to another account. Sign out or use the matching account.",
      };
    case "recovery_token_invalid":
      return {
        title: "Invalid link",
        body: "This recovery link is invalid. Request a new one or continue shopping.",
      };
    case "network":
      return {
        title: "Connection issue",
        body: "We could not reach the store. Check your connection and try again.",
      };
    default:
      return {
        title: "Could not restore bag",
        body: "Something went wrong while restoring your bag. You can continue shopping anytime.",
      };
  }
}
