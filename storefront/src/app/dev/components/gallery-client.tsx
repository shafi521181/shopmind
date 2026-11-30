"use client";

import { useState } from "react";
import {
  Accordion,
  Badge,
  Button,
  Checkbox,
  Drawer,
  Dropdown,
  EmptyState,
  ErrorState,
  IconButton,
  Input,
  Modal,
  Radio,
  Select,
  Skeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  ToastProvider,
  Tooltip,
  useToast,
} from "@/components/ui";
import { PaginationNumbers } from "@/components/pagination";
import {
  AddToCartButton,
  Breadcrumb,
  CategoryCard,
  CompareButton,
  OrderSummary,
  ProductAvailability,
  ProductBadge,
  ProductCard,
  ProductImage,
  ProductPrice,
  ProductRating,
  QuantitySelector,
  WishlistButton,
} from "@/components/commerce";
import {
  AIChatComposer,
  AIChatMessage,
  AIComparisonSummary,
  AIEntryPoint,
  AIExplanationPanel,
  AIRecommendationCard,
  FloatingAIAssistant,
  SuggestedPromptChips,
} from "@/components/ai";
import type { ProductCardModel } from "@/types/commerce";

const sampleProduct: ProductCardModel = {
  id: "1",
  slug: "sample-headphones",
  title: "Wireless Noise-Cancelling Headphones",
  brand: "Sample Brand",
  imageUrl: "/placeholders/product.svg",
  imageAlt: "Sample wireless headphones product placeholder",
  price: { amount: 39900, currency: "BDT" },
  compareAtPrice: { amount: 45900, currency: "BDT" },
  rating: 4.7,
  reviewCount: 128,
  badges: ["AI pick", "Sale"],
  availability: "in_stock",
};

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="scroll-mt-24 space-y-4 border-b border-border py-10">
      <h2 className="typo-editorial text-[length:var(--text-headline-md)] text-charcoal">{title}</h2>
      {children}
    </section>
  );
}

function ToastDemo() {
  const { push } = useToast();
  return (
    <Button
      variant="outline"
      onClick={() =>
        push({
          title: "Added to bag",
          description: "UI toast preview only.",
          tone: "success",
        })
      }
    >
      Show toast
    </Button>
  );
}

export function ComponentGalleryClient() {
  const [qty, setQty] = useState(1);
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [wish, setWish] = useState(false);
  const [compare, setCompare] = useState(false);

  return (
    <ToastProvider>
      <div className="container-shop pb-24">
        <header className="border-b border-border py-10">
          <p className="text-[length:var(--text-label-sm)] font-bold uppercase tracking-widest text-ai-violet">
            Development only
          </p>
          <h1 className="typo-editorial mt-2 text-[length:var(--text-headline-xl)]">
            ShopMind AI component gallery
          </h1>
          <p className="mt-3 max-w-2xl text-gray">
            Visual foundation from Stitch exports + approved tokens. Not a customer
            route. OpenAI is not connected.
          </p>
          <p className="mt-2 text-[length:var(--text-label-md)] text-outline">
            Check widths: 390 · 768 · 1280 · 1440
          </p>
        </header>

        <Section title="UI — Buttons & badges">
          <div className="flex flex-wrap items-center gap-3">
            <Button>Primary</Button>
            <Button variant="secondary">Promo</Button>
            <Button variant="soft">Soft AI</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="ghost">Ghost</Button>
            <Button loading>Loading</Button>
            <Button disabled>Disabled</Button>
            <IconButton label="Icon sample">✦</IconButton>
            <Badge variant="ai">AI</Badge>
            <Badge variant="promo">Deal</Badge>
            <Badge variant="success">In stock</Badge>
            <Tooltip content="Focus and hover me">
              <Button variant="outline" size="sm">
                Tooltip target
              </Button>
            </Tooltip>
          </div>
        </Section>

        <Section title="UI — Forms">
          <div className="grid gap-4 md:grid-cols-2">
            <Input label="Email" name="email" placeholder="you@example.com" pill />
            <Input label="With error" name="err" error="Required field" />
            <Select
              label="Delivery"
              name="delivery"
              placeholder="Choose method"
              options={[
                { value: "dhaka", label: "Dhaka metro" },
                { value: "nationwide", label: "Nationwide" },
              ]}
            />
            <Textarea label="Notes" name="notes" placeholder="Optional notes" />
            <Checkbox label="Save this address" name="save" />
            <div className="flex flex-col gap-2">
              <Radio label="Cash on delivery" name="pay" value="cod" defaultChecked />
              <Radio label="Card" name="pay" value="card" />
            </div>
          </div>
        </Section>

        <Section title="UI — Disclosure & overlays">
          <Tabs defaultValue="one">
            <TabsList>
              <TabsTrigger value="one">Featured</TabsTrigger>
              <TabsTrigger value="two">New</TabsTrigger>
            </TabsList>
            <TabsContent value="one">Featured panel content</TabsContent>
            <TabsContent value="two">New arrivals panel content</TabsContent>
          </Tabs>
          <Accordion
            items={[
              { id: "a", title: "Shipping", content: "Progressive disclosure sample." },
              { id: "b", title: "Returns", content: "14-day policy placeholder." },
            ]}
          />
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={() => setModalOpen(true)}>
              Open modal
            </Button>
            <Button variant="outline" onClick={() => setDrawerOpen(true)}>
              Open drawer
            </Button>
            <Dropdown
              label="EN / বাংলা"
              items={[
                { id: "en", label: "English", onSelect: () => undefined },
                { id: "bn", label: "বাংলা", onSelect: () => undefined },
              ]}
            />
            <ToastDemo />
          </div>
          <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Modal sample">
            <p className="text-gray">Accessible dialog with Escape + overlay close.</p>
          </Modal>
          <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title="Filters">
            <p className="text-gray">Mobile filter drawer pattern.</p>
          </Drawer>
        </Section>

        <Section title="UI — States">
          <div className="grid gap-4 md:grid-cols-3">
            <Skeleton className="h-32 w-full" />
            <EmptyState title="Bag is empty" description="Continue shopping to add items." />
            <ErrorState title="Payment failed" description="No fake success — show real errors." />
          </div>
          <PaginationNumbers
            currentPage={page}
            totalPages={11}
            hrefForPage={(p) => (p > 1 ? `?page=${p}` : "?")}
            onSelect={setPage}
          />
        </Section>

        <Section title="Commerce">
          <Breadcrumb
            items={[
              { label: "Home", href: "/" },
              { label: "Shop", href: "/shop" },
              { label: "Headphones" },
            ]}
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <ProductCard
              product={sampleProduct}
              wishlistActive={wish}
              compareActive={compare}
              onWishlistToggle={() => setWish((v) => !v)}
              onCompareToggle={() => setCompare((v) => !v)}
            />
            <div className="space-y-3 rounded-2xl bg-white p-4 shadow-[var(--shadow-card)]">
              <ProductImage src="/placeholders/product.svg" alt="Gallery product image" />
              <ProductPrice
                price={{ amount: 14900, currency: "BDT" }}
                compareAtPrice={{ amount: 17900, currency: "BDT" }}
              />
              <ProductRating rating={4.2} reviewCount={40} />
              <ProductBadge label="New" />
              <ProductAvailability status="low_stock" />
              <QuantitySelector value={qty} onChange={setQty} />
              <div className="flex gap-2">
                <WishlistButton active={wish} onToggle={() => setWish((v) => !v)} />
                <CompareButton active={compare} onToggle={() => setCompare((v) => !v)} />
              </div>
              <AddToCartButton price={{ amount: 14900, currency: "BDT" }} />
            </div>
            <CategoryCard
              title="Fine Fragrance"
              subtitle="Explore the edit"
              href="/categories/fragrance"
              imageUrl="/placeholders/category.svg"
              imageAlt="Fragrance category placeholder"
            />
          </div>
          <OrderSummary
            lines={[
              { id: "1", label: "Subtotal", amount: { amount: 39900, currency: "BDT" } },
              {
                id: "2",
                label: "Shipping",
                amount: { amount: 0, currency: "BDT" },
              },
              {
                id: "3",
                label: "Discount",
                amount: { amount: -2000, currency: "BDT" },
                emphasis: "discount",
              },
              {
                id: "4",
                label: "Total",
                amount: { amount: 37900, currency: "BDT" },
                emphasis: "total",
              },
            ]}
          />
        </Section>

        <Section title="AI (visual only)">
          <div className="flex flex-wrap gap-3">
            <AIEntryPoint />
            <AIEntryPoint variant="button" label="Open AI studio" />
            <AIEntryPoint variant="link" />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-3 rounded-2xl border border-border bg-white p-4">
              <AIChatMessage role="user" content="Headphones under ৳15,000 for Zoom + commute." />
              <AIChatMessage
                role="assistant"
                content="Preview response only. Live model calls are not enabled in Phase 02."
                timestamp="Just now"
              />
              <SuggestedPromptChips prompts={["Under ৳10,000", "Official warranty only"]} />
              <AIChatComposer onSend={() => undefined} />
            </div>
            <div className="space-y-4">
              <AIComparisonSummary
                summary="Shortlist favors ANC + mic quality within budget. Verify live stock before checkout."
                bullets={["Budget fit", "Commute noise", "Warranty claim needs catalog data"]}
              />
              <AIExplanationPanel explanation="Shown because it matches your stated constraints." />
              <AIComparisonSummary state="loading" />
              <AIComparisonSummary state="error" />
              <AIComparisonSummary state="unavailable" />
              <AIComparisonSummary state="escalate" onEscalate={() => undefined} />
            </div>
          </div>
          <AIRecommendationCard
            product={sampleProduct}
            rationale="Matches budget + commute use-case (demo copy)."
            showActions
          />
        </Section>

        <FloatingAIAssistant />
      </div>
    </ToastProvider>
  );
}
