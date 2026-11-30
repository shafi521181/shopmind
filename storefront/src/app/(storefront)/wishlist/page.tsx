import type { Metadata } from "next";
import { WishlistDesignView } from "@/features/wishlist/components/WishlistDesignView";

export const metadata: Metadata = {
  title: "Wishlist & Personal Archives",
  description:
    "Saved pieces, curated wardrobe shelves, and ShopMind comparison studio — Design parity.",
  robots: { index: false, follow: false },
};

/**
 * Design/14. Wishlist & Saved Items.html — wishlist body Design parity
 * (header/footer come from StorefrontShell).
 */
export default function WishlistPage() {
  return <WishlistDesignView />;
}
