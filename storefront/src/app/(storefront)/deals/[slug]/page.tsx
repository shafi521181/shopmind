import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageBreadcrumbs } from "@/components/layout/PageBreadcrumbs";
import { getCampaignBySlug, getCampaignProducts } from "@/services/campaigns";
import { listBrands } from "@/services/catalog";
import { ProductCard } from "@/components/commerce/ProductCard";
import { productToCardModel } from "@/lib/product-mapper";
import { EmptyState } from "@/components/ui/EmptyState";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const campaign = getCampaignBySlug(slug);
  if (!campaign) return { title: "Campaign" };
  return {
    title: campaign.title,
    description: campaign.summary,
  };
}

export default async function DealDetailPage({ params }: Props) {
  const { slug } = await params;
  const campaign = getCampaignBySlug(slug);
  if (!campaign) notFound();

  const [products, brands] = await Promise.all([
    getCampaignProducts(campaign),
    listBrands(),
  ]);

  return (
    <>
      <PageBreadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Deals", href: "/deals" },
          { label: campaign.title },
        ]}
      />
      <main className="container-shop space-y-8 pb-24">
        <header className="max-w-2xl space-y-2">
          <p className="text-[length:var(--text-label-sm)] font-bold uppercase text-ai-violet">
            {campaign.discountLabel}
          </p>
          <h1 className="typo-editorial text-[length:var(--text-headline-lg)]">{campaign.title}</h1>
          <p className="text-gray">{campaign.summary}</p>
          <p className="text-[length:var(--text-label-md)] text-outline">
            Status: {campaign.status} · Ends {new Date(campaign.endsAt).toLocaleString()}
          </p>
        </header>

        {campaign.status === "expired" ? (
          <EmptyState
            title="This campaign has expired"
            description="Promotional filtering is disabled for ended campaigns."
            action={
              <Link href="/deals" className="font-semibold text-ai-violet underline">
                Browse other deals
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => {
              const brand = brands.find((b) => b.id === product.brandId);
              const card = productToCardModel(product);
              if (brand) card.brand = brand.name;
              return <ProductCard key={product.id} product={card} showActions={false} />;
            })}
          </div>
        )}
      </main>
    </>
  );
}
