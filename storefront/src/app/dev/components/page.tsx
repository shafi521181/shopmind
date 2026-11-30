import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ComponentGalleryClient } from "./gallery-client";

export const metadata: Metadata = {
  title: "Component Gallery (Dev)",
  robots: { index: false, follow: false },
};

export default function DevComponentGalleryPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <ComponentGalleryClient />;
}
