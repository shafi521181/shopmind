"use client";

import Link from "next/link";
import Image from "next/image";
import { useMemo, useState } from "react";
import type { Brand, Product } from "@/types/catalog";
import { buildCompareMatrix } from "@/lib/compare-matrix";
import { ProductPrice } from "@/components/commerce/ProductPrice";
import { ProductAvailability } from "@/components/commerce/ProductAvailability";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { useCommerce } from "@/providers/CommerceProvider";
import { useBagActions } from "@/hooks/useBagActions";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/cn";

export function CompareTable({
  products,
  brands,
}: {
  products: Product[];
  brands: Brand[];
}) {
  const { removeFromCompare } = useCommerce();
  const { addToBag } = useBagActions();
  const { push } = useToast();
  const [diffsOnly, setDiffsOnly] = useState(false);
  const matrix = useMemo(() => buildCompareMatrix(products), [products]);
  const rows = diffsOnly ? matrix.filter((r) => r.differs) : matrix;

  return (
    <div className="space-y-4">
      <Checkbox
        label="Highlight differences only"
        checked={diffsOnly}
        onChange={(e) => setDiffsOnly(e.target.checked)}
      />

      <div className="overflow-x-auto rounded-2xl border border-border bg-white">
        <table className="min-w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-border bg-surface-low">
              <th className="sticky left-0 z-10 min-w-[8rem] bg-surface-low p-3 text-[length:var(--text-label-sm)] uppercase tracking-wide text-outline">
                Attribute
              </th>
              {products.map((product) => {
                const brand = brands.find((b) => b.id === product.brandId);
                return (
                  <th key={product.id} className="min-w-[14rem] p-3 align-top">
                    <div className="relative mx-auto mb-3 aspect-[4/3] w-full max-w-[12rem] overflow-hidden rounded-xl bg-surface-low">
                      <Image
                        src={product.imageUrl}
                        alt={product.imageAlt}
                        fill
                        sizes="200px"
                        className="object-contain p-3"
                      />
                    </div>
                    {brand ? (
                      <p className="text-[length:var(--text-label-sm)] font-semibold uppercase tracking-wide text-ai-violet">
                        {brand.name}
                      </p>
                    ) : null}
                    <Link
                      href={`/products/${product.slug}`}
                      className="text-[length:var(--text-label-lg)] font-semibold text-charcoal hover:underline"
                    >
                      {product.title}
                    </Link>
                    <div className="mt-2">
                      <ProductPrice price={product.price} compareAtPrice={product.compareAtPrice} />
                      <ProductAvailability status={product.availability} />
                    </div>
                    <div className="mt-3 flex flex-col gap-2">
                      <Button
                        size="sm"
                        disabled={product.availability === "out_of_stock"}
                        onClick={() => {
                          const variant =
                            product.variants.find((v) => v.availability !== "out_of_stock") ??
                            product.variants[0];
                          if (!variant) {
                            push({
                              title: "Missing variant",
                              description: "No purchasable variant on this product.",
                              tone: "error",
                            });
                            return;
                          }
                          void addToBag({
                            productId: product.id,
                            variantId: variant.id,
                            quantity: 1,
                          }).then((result) => {
                            if (!result.ok) {
                              push({
                                title: "Couldn’t add to bag",
                                description: result.message,
                                tone: "error",
                              });
                              return;
                            }
                            push({
                              title: "Added to bag",
                              description: product.title,
                              tone: "success",
                            });
                          });
                        }}
                      >
                        Add to Bag
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => removeFromCompare(product.id)}
                      >
                        Remove
                      </Button>
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={products.length + 1}
                  className="p-6 text-center text-gray"
                >
                  {diffsOnly
                    ? "No differing catalog attributes among these products."
                    : "No comparable attributes listed — we won’t invent specifications."}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.key} className="border-b border-border">
                  <th
                    scope="row"
                    className={cn(
                      "sticky left-0 z-10 bg-white p-3 text-[length:var(--text-label-md)] font-semibold text-charcoal",
                      row.differs && "text-ai-violet",
                    )}
                  >
                    {row.label}
                    {row.differs ? (
                      <span className="ml-2 text-[length:var(--text-label-sm)] font-medium text-promo-ink">
                        differs
                      </span>
                    ) : null}
                  </th>
                  {row.cells.map((cell, i) => (
                    <td
                      key={`${row.key}-${products[i]?.id}`}
                      className={cn(
                        "p-3 text-[length:var(--text-body-md)]",
                        row.differs && !cell.missing && "bg-soft-violet/30 font-semibold",
                        cell.missing && "text-outline",
                      )}
                    >
                      {cell.missing ? "—" : cell.value}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
