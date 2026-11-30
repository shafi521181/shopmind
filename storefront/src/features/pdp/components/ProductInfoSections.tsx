"use client";

import type { Product } from "@/types/catalog";
import { Accordion } from "@/components/ui/Accordion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import { EmptyState } from "@/components/ui/EmptyState";
import { cmsBodyToSafeHtml } from "@/lib/safe-html";
import { ReviewSummaryPanel } from "./ReviewSummaryPanel";

export function ProductInfoSections({ product }: { product: Product }) {
  const descriptionHtml = product.description ? cmsBodyToSafeHtml(product.description) : "";
  const specRows = product.attributes.map((attr) => (
    <div
      key={attr.key}
      className="flex items-baseline justify-between gap-4 border-b border-border py-3"
    >
      <dt className="text-[length:var(--text-body-md)] text-gray">{attr.label}</dt>
      <dd className="text-right text-[length:var(--text-body-md)] font-semibold text-charcoal">
        {attr.value}
      </dd>
    </div>
  ));

  return (
    <div className="space-y-8">
      {product.benefits?.length ? (
        <Accordion
          type="single"
          items={[
            {
              id: "benefits",
              title: "Key benefits",
              content: (
                <ul className="list-disc space-y-1 pl-5">
                  {product.benefits.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              ),
            },
          ]}
        />
      ) : null}

      <Tabs defaultValue="description">
        <TabsList>
          <TabsTrigger value="description">Description</TabsTrigger>
          <TabsTrigger value="specs">Specifications</TabsTrigger>
          <TabsTrigger value="reviews">Reviews</TabsTrigger>
          <TabsTrigger value="faqs">FAQs</TabsTrigger>
        </TabsList>
        <TabsContent value="description">
          {descriptionHtml ? (
            <div
              className="product-description max-w-none text-[length:var(--text-body-md)] text-gray [&_a]:text-primary [&_a]:underline [&_blockquote]:border-l-4 [&_blockquote]:border-border [&_blockquote]:pl-4 [&_h2]:mt-6 [&_h2]:text-[length:var(--text-headline-sm)] [&_h2]:font-semibold [&_h2]:text-charcoal [&_h3]:mt-5 [&_h3]:font-semibold [&_h3]:text-charcoal [&_h4]:mt-4 [&_h4]:font-semibold [&_img]:my-4 [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-xl [&_li]:my-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-3 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-surface-container-low [&_pre]:p-3 [&_table]:my-4 [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-border [&_td]:p-2 [&_th]:border [&_th]:border-border [&_th]:bg-surface-container-low [&_th]:p-2 [&_th]:text-left [&_ul]:list-disc [&_ul]:pl-5"
              data-testid="pdp-description"
              dangerouslySetInnerHTML={{ __html: descriptionHtml }}
            />
          ) : (
            <EmptyState
              title="No description yet"
              description="Product description will appear when provided by catalog/CMS."
            />
          )}
        </TabsContent>
        <TabsContent value="specs">
          {specRows.length ? (
            <dl>{specRows}</dl>
          ) : (
            <EmptyState
              title="No specifications listed"
              description="We don’t invent technical specs. Values appear only from catalog data."
            />
          )}
        </TabsContent>
        <TabsContent value="reviews">
          <div className="space-y-4">
            <ReviewSummaryPanel productSlug={product.slug} />
            {product.reviews?.length ? (
              <ul className="space-y-4">
                {product.reviews.map((review) => (
                  <li key={review.id} className="rounded-xl border border-border bg-white p-4">
                    <p className="text-[length:var(--text-label-md)] font-semibold">{review.author}</p>
                    <p className="mt-1 text-[length:var(--text-label-sm)] text-outline">
                      {new Date(review.createdAt).toLocaleDateString()}
                      {typeof review.rating === "number" ? ` · ${review.rating}/5` : ""}
                    </p>
                    <p className="mt-2 text-[length:var(--text-body-md)] text-gray">{review.body}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                title="No reviews yet"
                description="Reviews display only when supplied by the catalog — never fabricated."
              />
            )}
          </div>
        </TabsContent>
        <TabsContent value="faqs">
          {product.faqs?.length ? (
            <Accordion
              type="multiple"
              items={product.faqs.map((faq) => ({
                id: faq.id,
                title: faq.question,
                content: faq.answer,
              }))}
            />
          ) : (
            <EmptyState
              title="No FAQs listed"
              description="Ask ShopMind AI for guided help, or check Help for store policies."
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
