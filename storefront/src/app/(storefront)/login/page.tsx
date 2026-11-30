import type { Metadata } from "next";
import { SignInDesignView } from "@/features/auth/components/SignInDesignView";

export const metadata: Metadata = {
  title: "Welcome Back",
  description:
    "Sign in to ShopMind atelier for curated orders, wishlist, and VIP concierge assistance.",
  robots: { index: false, follow: false },
};

/**
 * Design/11. Login.html — sign-in body Design parity
 * (header/footer come from StorefrontShell).
 */
export default function LoginPage() {
  return <SignInDesignView />;
}
