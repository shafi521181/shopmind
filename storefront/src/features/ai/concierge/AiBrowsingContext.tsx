"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { apiClient, type ApiData } from "@/lib/api-client";

function humanize(slug: string): string {
  return decodeURIComponent(slug).replace(/[-_]+/g, " ");
}

function staticLabel(pathname: string): string {
  if (pathname === "/") return "ShopMind AI";
  if (pathname === "/shop" || pathname.startsWith("/shop/")) return "Shop";
  if (pathname === "/deals" || pathname.startsWith("/deals/")) return "Deals";
  if (pathname.startsWith("/products/")) return "Product";
  if (pathname.startsWith("/categories/")) return "Category";
  if (pathname.startsWith("/brands/")) return "Brand";
  return "ShopMind AI";
}

export function useBrowsingLabel(): string {
  const pathname = usePathname() || "/";
  const [label, setLabel] = useState("ShopMind AI");

  useEffect(() => {
    setLabel(staticLabel(pathname));
    const product = pathname.match(/^\/products\/([^/]+)$/);
    const category = pathname.match(/^\/categories\/([^/]+)$/);
    const brand = pathname.match(/^\/brands\/([^/]+)$/);
    const slug = product?.[1] ?? category?.[1] ?? brand?.[1];
    if (!slug) return;
    const path = product
      ? `/catalog/products/${encodeURIComponent(slug)}`
      : category
        ? `/catalog/categories/${encodeURIComponent(slug)}`
        : `/catalog/brands/${encodeURIComponent(slug)}`;
    let cancelled = false;
    apiClient<ApiData<{ name?: string }>>({ path })
      .then((res) => {
        if (!cancelled && res.data?.name) setLabel(res.data.name);
      })
      .catch(() => {
        if (!cancelled) setLabel(humanize(slug));
      });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  return label;
}

export function AiBrowsingContext({ label }: { label: string }) {
  return (
    <div className="flex min-w-0 items-center justify-between bg-surface-container px-space-md py-1.5">
      <div className="flex min-w-0 items-center gap-space-xs">
        <span className="material-symbols-outlined text-[15px] text-primary" aria-hidden>sensors</span>
        <p className="truncate font-label-sm text-label-sm text-on-surface">
          Browsing: <strong>{label}</strong>
        </p>
      </div>
    </div>
  );
}
