"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useCommerce } from "@/providers/CommerceProvider";
import { fixtureProducts } from "@/data/fixtures/catalog";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";

export function CompareTray() {
  const { compareIds, compareLimit, removeFromCompare, clearCompare } =
    useCommerce();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted || compareIds.length === 0) return null;

  const products = compareIds
    .map((id) => fixtureProducts.find((p) => p.id === id))
    .filter(Boolean);

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-white/95 shadow-[var(--shadow-md)] backdrop-blur"
      role="region"
      aria-label="Comparison tray"
    >
      <div className="container-shop flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto">
          <p className="shrink-0 text-[length:var(--text-label-md)] font-semibold text-charcoal">
            Compare {compareIds.length}/{compareLimit}
          </p>
          {products.map((product) =>
            product ? (
              <div
                key={product.id}
                className="relative flex shrink-0 items-center gap-2 rounded-full border border-border bg-surface-low py-1 pl-1 pr-2"
              >
                <span className="relative h-8 w-8 overflow-hidden rounded-full bg-white">
                  <Image
                    src={product.imageUrl}
                    alt=""
                    fill
                    sizes="32px"
                    className="object-cover"
                  />
                </span>
                <span className="max-w-[8rem] truncate text-[length:var(--text-label-sm)] font-medium">
                  {product.title}
                </span>
                <IconButton
                  label={`Remove ${product.title} from compare`}
                  size="sm"
                  onClick={() => removeFromCompare(product.id)}
                >
                  ×
                </IconButton>
              </div>
            ) : null,
          )}
        </div>
        <div className="flex shrink-0 gap-2">
          <Button variant="ghost" size="sm" onClick={clearCompare}>
            Clear
          </Button>
          <Link
            href={`/compare?ids=${compareIds.join(",")}`}
            className="inline-flex h-9 items-center justify-center rounded-full bg-ai-violet px-4 text-[length:var(--text-label-md)] font-semibold text-[#ffffff]"
          >
            Open comparison
          </Link>
        </div>
      </div>
    </div>
  );
}
