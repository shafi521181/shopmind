import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageBreadcrumbs } from "@/components/layout/PageBreadcrumbs";
import { PolicyDocumentView } from "@/features/content/components";
import { ReturnsPolicyDesignView } from "@/features/content/components/ReturnsPolicyDesignView";
import { getPolicyBySlug, listPolicies } from "@/services/policies";

type Props = { params: Promise<{ slug: string }> };

const POLICY_HUB_SLUGS = ["returns", "shipping", "refunds"] as const;

export async function generateStaticParams() {
  return listPolicies().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if ((POLICY_HUB_SLUGS as readonly string[]).includes(slug)) {
    return {
      title: "Shipping, Delivery & Returns Policy Hub",
      description:
        "Climate-shielded transit, doorstep verification, guided returns, and audited refund telemetries across Bangladesh.",
    };
  }
  const doc = getPolicyBySlug(slug);
  if (!doc) return { title: "Policy" };
  return {
    title: doc.title,
    description: doc.summary,
  };
}

export default async function PolicyPage({ params }: Props) {
  const { slug } = await params;

  if ((POLICY_HUB_SLUGS as readonly string[]).includes(slug)) {
    return <ReturnsPolicyDesignView />;
  }

  const doc = getPolicyBySlug(slug);
  if (!doc) notFound();

  return (
    <>
      <PageBreadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Policies" },
          { label: doc.title },
        ]}
      />
      <main className="container-shop pb-24">
        <PolicyDocumentView doc={doc} />
      </main>
    </>
  );
}
