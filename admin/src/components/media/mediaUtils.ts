import { useEffect, useState } from "react";
import { env } from "@/config/env";

export const IMAGE_MIMES = ["image/jpeg", "image/png", "image/webp"] as const;
export const IMAGE_ACCEPT = IMAGE_MIMES.join(",");
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

export type ImageFileCheck = { ok: true } | { ok: false; error: string };

export function validateImageFile(
  file: File,
  options: { maxBytes?: number; mimes?: readonly string[] } = {},
): ImageFileCheck {
  const mimes = options.mimes ?? IMAGE_MIMES;
  const maxBytes = options.maxBytes ?? IMAGE_MAX_BYTES;
  if (!mimes.includes(file.type)) {
    return { ok: false, error: `${file.name}: only JPEG, PNG or WebP images are allowed.` };
  }
  if (file.size > maxBytes) {
    return { ok: false, error: `${file.name}: image must be ${Math.round(maxBytes / 1024 / 1024)}MB or smaller.` };
  }
  if (file.size === 0) {
    return { ok: false, error: `${file.name}: file is empty.` };
  }
  return { ok: true };
}

/**
 * Accepts storage-relative paths (`catalog/x.webp`), root-relative paths (`/storage/x.webp`)
 * and absolute http(s) URLs. Rejects javascript:/data:/protocol-relative and whitespace/quote injection.
 */
export function validateImageReference(value: string): ImageFileCheck {
  const v = value.trim();
  if (!v) return { ok: false, error: "Enter an image URL or path." };
  if (/[\s<>"'`]/.test(v)) return { ok: false, error: "URL contains invalid characters." };
  if (v.startsWith("//")) return { ok: false, error: "Protocol-relative URLs are not allowed." };
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(v)?.[1]?.toLowerCase();
  if (scheme && scheme !== "https" && scheme !== "http") {
    return { ok: false, error: "Only https:// (or http://) image URLs are allowed." };
  }
  if (scheme) {
    try {
      new URL(v);
    } catch {
      return { ok: false, error: "URL is not valid." };
    }
  }
  return { ok: true };
}

/** Resolve a stored image reference to something an <img> can load. */
export function resolveMediaUrl(value: string | null | undefined): string | null {
  const v = (value ?? "").trim();
  if (!v) return null;
  if (/^https?:\/\//i.test(v) || v.startsWith("blob:")) return v;
  if (v.startsWith("/")) return `${env.apiOrigin}${v}`;
  return `${env.apiOrigin}/storage/${v.replace(/^storage\//, "")}`;
}

/**
 * Object URLs for staged Files. URLs are created from event handlers and revoked
 * explicitly on removal, plus all at once when the owning component unmounts.
 */
export function useObjectUrlRegistry() {
  const [registry] = useState(() => {
    const urls = new Set<string>();
    return {
      create(file: File): string {
        const url = URL.createObjectURL(file);
        urls.add(url);
        return url;
      },
      revoke(url: string | null | undefined) {
        if (url && urls.has(url)) {
          URL.revokeObjectURL(url);
          urls.delete(url);
        }
      },
      revokeAll() {
        for (const url of urls) URL.revokeObjectURL(url);
        urls.clear();
      },
    };
  });
  useEffect(() => () => registry.revokeAll(), [registry]);
  return registry;
}

export function formatBytes(bytes?: number | null): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
