import type { ReactNode } from "react";
import { CheckoutShell } from "@/components/layout/CheckoutShell";

export default function CheckoutLayout({ children }: { children: ReactNode }) {
  return <CheckoutShell>{children}</CheckoutShell>;
}
