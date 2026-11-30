import type { Metadata } from "next";
import { CmsEditorialBand } from "@/cms/CmsEditorialBand";
import { CompareDesignView } from "@/features/compare/components/CompareDesignView";

export const metadata: Metadata = {
  title: "Product Comparison Studio",
  description:
    "Side-by-side ShopMind acoustic comparison — design craft, ANC engineering, and Dhaka practicality.",
  robots: { index: false, follow: false },
};

export default function ComparePage() {
  return (
    <>
      <CmsEditorialBand slug="compare-editorial" />
      <CompareDesignView />
    </>
  );
}
