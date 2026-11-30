import type { Metadata } from "next";
import { RegistrationDesignView } from "@/features/auth/components/RegistrationDesignView";

export const metadata: Metadata = {
  title: "Begin Your Journey",
  description:
    "Create your ShopMind atelier patron account for curated acquisitions and white-glove delivery.",
  robots: { index: false, follow: false },
};

/**
 * Design/11 Register.html — registration body Design parity
 * (header/footer come from StorefrontShell).
 */
export default function RegisterPage() {
  return <RegistrationDesignView />;
}
