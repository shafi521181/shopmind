import Link from "next/link";
import { footerContact, footerGroups as defaultFooterGroups, type FooterGroup } from "@/config/navigation";
import { Mail, Phone, ShieldCheck } from "@/components/icons";
import { BrandLogo } from "./BrandLogo";

export function SiteFooter({ groups = defaultFooterGroups }: { groups?: FooterGroup[] }) {
  return (
    <footer className="mt-auto border-t border-border bg-white">
      <div className="container-shop grid gap-10 py-12 md:grid-cols-2 xl:grid-cols-4">
        <div className="space-y-4">
          <BrandLogo />
          <p className="max-w-xs text-[length:var(--text-body-md)] text-gray">
            Less browsing. Better decisions. Faster shopping.
          </p>
          <div className="space-y-2 text-[length:var(--text-label-md)] text-muted">
            <p className="flex items-center gap-2">
              <Mail className="h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={1.6} aria-hidden />
              <a
                className="inline-flex min-h-11 items-center hover:text-charcoal"
                href={`mailto:${footerContact.email}`}
              >
                {footerContact.email}
              </a>
            </p>
            <p className="flex items-center gap-2">
              <Phone className="h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={1.6} aria-hidden />
              <a
                className="inline-flex min-h-11 items-center hover:text-charcoal"
                href={`tel:${footerContact.phone.replace(/\s/g, "")}`}
              >
                {footerContact.phone}
              </a>
            </p>
            <p className="flex items-start gap-2 text-outline">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.6} aria-hidden />
              {footerContact.note}
            </p>
          </div>
        </div>

        {groups.map((group) => (
          <div key={group.id}>
            <h2 className="mb-3 text-[length:var(--text-label-md)] font-bold uppercase tracking-wide text-charcoal">
              {group.title}
            </h2>
            <ul className="space-y-2">
              {group.links.map((link) => (
                <li key={link.id}>
                  <Link
                    href={link.href}
                    className="inline-flex min-h-11 items-center py-2 text-[length:var(--text-body-md)] text-gray hover:text-charcoal hover:underline"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-border">
        <div className="container-shop flex flex-col gap-2 py-4 text-[length:var(--text-label-md)] text-outline sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} ShopMind AI. All rights reserved.</p>
          <p>Prices shown in BDT (৳). Delivery promises come from live order rules only.</p>
        </div>
      </div>
    </footer>
  );
}
