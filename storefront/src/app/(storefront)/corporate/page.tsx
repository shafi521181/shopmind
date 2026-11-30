import type { Metadata } from "next";
import { CmsEditorialBand } from "@/cms/CmsEditorialBand";
import { PageBreadcrumbs } from "@/components/layout/PageBreadcrumbs";
import { CorporateRfqForm } from "@/features/corporate/components";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Corporate & bulk orders",
  description: "Request a quote for corporate and bulk purchasing with ShopMind.",
};

export default function CorporatePage() {
  return (
    <>
      <PageBreadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Corporate / bulk" },
        ]}
      />
      <CmsEditorialBand slug="corporate-editorial" />
      <main className="container-shop grid grid-cols-1 gap-10 pb-24 lg:grid-cols-2">
        <div className="space-y-4">
          <h1 className="typo-editorial text-[length:var(--text-headline-lg)]">
            Corporate & bulk orders
          </h1>
          <p className="text-[length:var(--text-body-md)] text-gray">
            Submit an RFQ with company details, product needs, quantity, and optional attachments.
            Confirmation is shown only after the request is accepted by the backend/adapter.
          </p>
          <ul className="list-disc space-y-1 pl-5 text-[length:var(--text-body-md)] text-gray">
            <li>Single-vendor procurement — no marketplace seller flows</li>
            <li>File validation for PDF/PNG/JPG/XLSX up to 5MB</li>
            <li>
              Browse catalog first via{" "}
              <Link href="/shop" className="font-semibold text-ai-violet">
                Shop
              </Link>
            </li>
          </ul>
        </div>
        <CorporateRfqForm />
      </main>
    </>
  );
}
