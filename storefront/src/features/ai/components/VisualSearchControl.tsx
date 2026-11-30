"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ApiError } from "@/lib/api-client";
import { formatMoney } from "@/lib/format-money";
import {
  runVisualSearch,
  type VisualSearchProduct,
  type VisualSearchResponse,
} from "@/services/live/visual-search-api";

type Status = "idle" | "loading" | "ready" | "invalid" | "empty" | "error";

export function VisualSearchControl() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [result, setResult] = useState<VisualSearchResponse | null>(null);

  const openPicker = () => inputRef.current?.click();

  const onFile = async (file: File | null) => {
    if (!file) return;
    if (previewUrl && typeof URL !== "undefined" && "revokeObjectURL" in URL) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(
      typeof URL !== "undefined" && "createObjectURL" in URL ? URL.createObjectURL(file) : null,
    );
    setStatus("loading");
    setMessage(null);
    setResult(null);

    try {
      const data = await runVisualSearch(file, { limit: 8 });
      setResult(data);
      if (data.result_count < 1) {
        setStatus("empty");
        setMessage(data.note || "No visually similar products found.");
      } else {
        setStatus("ready");
      }
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : null;
      if (apiErr && (apiErr.status === 422 || apiErr.code?.includes("image") || apiErr.code?.includes("media"))) {
        setStatus("invalid");
        setMessage(apiErr.message || "That image could not be used. Try a JPEG, PNG, or WebP under 5MB.");
      } else {
        setStatus("error");
        setMessage(apiErr?.message || "Visual search failed. Please try again.");
      }
    }
  };

  return (
    <div className="w-full space-y-3" data-testid="visual-search-control">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        aria-label="Upload image for visual search"
        onChange={(e) => void onFile(e.target.files?.[0] ?? null)}
      />
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={openPicker}
          className="inline-flex items-center gap-2 rounded-full border border-primary-container/30 bg-primary-container/10 px-4 py-2 font-label-md text-label-md font-semibold text-primary-container transition hover:bg-primary-container/15"
          data-testid="visual-search-trigger"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden>
            photo_camera
          </span>
          Visual search
        </button>
        <span className="font-label-sm text-label-sm text-on-surface-variant">
          Local image match · uploads are not kept · neural quality unverified
        </span>
      </div>

      {previewUrl ? (
        <div className="mx-auto flex max-w-xs items-center gap-3 rounded-xl bg-surface-container-low/60 p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={previewUrl} alt="Selected search image preview" className="h-16 w-16 rounded-lg object-cover" />
          <p className="text-left font-label-sm text-label-sm text-on-surface-variant">
            Query image is processed ephemerally and not stored in the catalog.
          </p>
        </div>
      ) : null}

      {status === "loading" ? (
        <p className="font-body-md text-body-md text-on-surface-variant" data-testid="visual-search-loading">
          Matching catalog images…
        </p>
      ) : null}
      {status === "invalid" ? (
        <p className="font-body-md text-body-md text-error" data-testid="visual-search-invalid">
          {message}
        </p>
      ) : null}
      {status === "error" ? (
        <p className="font-body-md text-body-md text-error" data-testid="visual-search-error">
          {message}
        </p>
      ) : null}
      {status === "empty" ? (
        <p className="font-body-md text-body-md text-on-surface-variant" data-testid="visual-search-empty">
          {message || "No visually similar products found."}
        </p>
      ) : null}

      {status === "ready" && result ? (
        <div className="space-y-3" data-testid="visual-search-results">
          <p className="font-label-sm text-label-sm text-on-surface-variant">
            {result.result_count} visual matches · {result.feature_kind} · neural quality {result.neural_quality}
          </p>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {result.products.map((product) => (
              <VisualMatchCard key={product.id} product={product} />
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function VisualMatchCard({ product }: { product: VisualSearchProduct }) {
  const title = product.title || product.name || `Product #${product.id}`;
  const price =
    product.price_amount_minor != null
      ? formatMoney({
          amount: Math.round(product.price_amount_minor / 100),
          currency: product.currency_code || "BDT",
        })
      : null;

  return (
    <li className="rounded-xl bg-surface-container-lowest p-2 text-left shadow-sm">
      <Link href={`/products/${product.slug}`} className="block space-y-2">
        <div className="relative aspect-square overflow-hidden rounded-lg bg-surface-container-low">
          {product.image_url ? (
            <Image
              src={product.image_url}
              alt={product.image_alt || title}
              fill
              className="object-cover"
              sizes="160px"
              unoptimized
            />
          ) : (
            <div className="flex h-full items-center justify-center text-outline">No image</div>
          )}
        </div>
        <div>
          <p className="line-clamp-2 font-label-md text-label-md font-semibold text-on-surface">{title}</p>
          {price ? <p className="font-label-sm text-label-sm text-on-surface-variant">{price}</p> : null}
          {product.visual_score != null ? (
            <p className="font-label-sm text-label-sm text-outline">
              Score {product.visual_score.toFixed(3)}
            </p>
          ) : null}
        </div>
      </Link>
    </li>
  );
}
