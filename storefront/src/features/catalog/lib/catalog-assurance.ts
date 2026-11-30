/**
 * Trust copy for listing pages. Statements must stay true without per-order data:
 * no delivery times, warranty terms, payment methods, or provenance guarantees.
 */
export const catalogAssurancePoints = [
  {
    title: "Live Catalog Prices",
    description: "Prices and offers come straight from the store catalog.",
    href: undefined,
  },
  {
    title: "Real Stock Status",
    description: "Availability is shown per product and re-checked at checkout.",
    href: undefined,
  },
  {
    title: "Delivery at Checkout",
    description: "Delivery options and fees are calculated for your address at checkout.",
    href: undefined,
  },
  {
    title: "Returns & Help",
    description: "Read the returns policy or contact us about any order.",
    href: "/returns",
  },
] as const;
