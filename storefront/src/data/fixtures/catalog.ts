/**
 * DEVELOPMENT FIXTURES ONLY — isolated catalog for discovery + PDP/compare UI.
 * Not live stock, ratings, warranty, or campaign pricing.
 */
import type { Brand, Category, Product } from "@/types/catalog";
import { shopMedia } from "@/data/fixtures/shop-media";

export const fixtureCategories: Category[] = [
  {
    id: "cat-fashion",
    slug: "fashion-silks",
    title: "Fashion & Fine Silks",
    description: "Jamdani, muslin, and ready-to-wear silhouettes.",
    imageUrl: shopMedia.catFashion,
    imageAlt: "Fashion and fine silks",
    attributeSchema: [
      {
        key: "fabric",
        label: "Fabric",
        type: "enum",
        options: [
          { value: "jamdani", label: "Jamdani" },
          { value: "muslin", label: "Muslin" },
          { value: "silk", label: "Silk" },
        ],
      },
      {
        key: "occasion",
        label: "Occasion",
        type: "enum",
        options: [
          { value: "everyday", label: "Everyday" },
          { value: "festive", label: "Festive" },
        ],
      },
    ],
  },
  {
    id: "cat-audio",
    slug: "audio-tech",
    title: "Minimalist Audio & Tech",
    description: "Headphones, speakers, and focused electronics.",
    imageUrl: shopMedia.catAudio,
    imageAlt: "Audio and tech",
    attributeSchema: [
      {
        key: "connectivity",
        label: "Connectivity",
        type: "enum",
        options: [
          { value: "bluetooth", label: "Bluetooth" },
          { value: "wired", label: "Wired" },
        ],
      },
      {
        key: "anc",
        label: "Noise cancelling",
        type: "boolean",
      },
    ],
  },
  {
    id: "cat-electronics",
    slug: "electronics",
    title: "Electronics",
    description:
      "Thoughtfully selected devices, intelligent essentials, and everyday technology.",
    imageUrl: shopMedia.catAudio,
    imageAlt: "Electronics category",
    attributeSchema: [
      {
        key: "connectivity",
        label: "Connectivity",
        type: "enum",
        options: [
          { value: "bluetooth", label: "Bluetooth" },
          { value: "wired", label: "Wired" },
          { value: "wifi", label: "Wi-Fi" },
        ],
      },
      {
        key: "anc",
        label: "Noise cancelling",
        type: "boolean",
      },
    ],
  },

  {
    id: "cat-home",
    slug: "home-living",
    title: "Home & Artisanal Living",
    description: "Objects for daily rituals at home.",
    imageUrl: shopMedia.catHome,
    imageAlt: "Home living",
    attributeSchema: [
      {
        key: "material",
        label: "Material",
        type: "enum",
        options: [
          { value: "stoneware", label: "Stoneware" },
          { value: "teak", label: "Teak" },
          { value: "brass", label: "Brass" },
        ],
      },
    ],
  },
  {
    id: "cat-fragrance",
    slug: "fragrance",
    title: "Botanical Perfumery",
    description: "Extrats and everyday scents.",
    imageUrl: shopMedia.catFragrance,
    imageAlt: "Fragrance",
    attributeSchema: [
      {
        key: "concentration",
        label: "Concentration",
        type: "enum",
        options: [
          { value: "edp", label: "Eau de Parfum" },
          { value: "extrait", label: "Extrait" },
        ],
      },
    ],
  },
];

export const fixtureBrands: Brand[] = [
  {
    id: "brand-fixture-studio",
    slug: "fixture-studio",
    name: "Fixture Studio",
    description: "Fixture apparel atelier for discovery demos.",
    imageUrl: "/placeholders/category.svg",
    imageAlt: "Fixture Studio brand",
  },
  {
    id: "brand-fixture-audio",
    slug: "fixture-audio",
    name: "Fixture Audio",
    description: "Fixture audio brand for listing filters.",
    imageUrl: "/placeholders/product.svg",
    imageAlt: "Fixture Audio brand",
  },
  {
    id: "brand-fixture-home",
    slug: "fixture-home",
    name: "Fixture Home",
    description: "Fixture home objects brand.",
    imageUrl: "/placeholders/category.svg",
    imageAlt: "Fixture Home brand",
  },
  {
    id: "brand-fixture-parfum",
    slug: "fixture-parfum",
    name: "Fixture Parfum",
    description: "Fixture fragrance brand.",
    imageUrl: "/placeholders/product.svg",
    imageAlt: "Fixture Parfum brand",
  },
];

const fixturePolicies = {
  shipping: "Delivery estimates confirm at checkout from catalog/CMS data (fixture note).",
  returns: "Return window follows the product policy recorded in catalog (fixture note).",
  source: "fixture" as const,
};

function p(
  partial: Omit<Product, "variants"> & {
    variantLabel?: string;
    variants?: Product["variants"];
  },
): Product {
  const { variantLabel, variants, ...product } = partial;
  return {
    ...product,
    policies: product.policies ?? fixturePolicies,
    gallery: product.gallery ?? [
      { url: product.imageUrl, alt: product.imageAlt },
      { url: "/placeholders/category.svg", alt: `${product.title} detail view` },
    ],
    variants:
      variants ??
      [
        {
          id: `${product.id}-v1`,
          sku: `${product.slug.toUpperCase()}-01`,
          label: variantLabel ?? "Default",
          price: product.price,
          compareAtPrice: product.compareAtPrice,
          availability: product.availability,
          attributes: product.attributes,
        },
      ],
  };
}

export const fixtureProducts: Product[] = [
  p({
    id: "p1",
    slug: "heritage-jamdani-stole",
    title: "Heritage Jamdani Stole",
    description:
      "Handloom jamdani stole with a soft drape. Specs below come from catalog attributes only.",
    brandId: "brand-fixture-studio",
    categoryId: "cat-fashion",
    imageUrl: "/placeholders/product.svg",
    imageAlt: "Heritage Jamdani stole",
    price: { amount: 12500, currency: "BDT" },
    availability: "in_stock",
    badges: ["Featured"],
    createdAt: "2026-10-01T00:00:00.000Z",
    benefits: ["Handloom weave recorded in catalog", "Festive occasion tagging", "Lightweight drape"],
    faqs: [
      {
        id: "p1-f1",
        question: "Is this a verified handloom piece?",
        answer: "Catalog marks fabric as jamdani. Authenticity claims beyond that require CMS/API copy.",
      },
    ],
    reviews: [
      {
        id: "p1-r1",
        author: "Fixture reviewer",
        body: "Fixture review for PDP tabs — not a live customer rating.",
        createdAt: "2026-10-12T00:00:00.000Z",
      },
    ],
    relatedProductIds: ["p2", "p11"],
    attributes: [
      { key: "fabric", label: "Fabric", value: "jamdani" },
      { key: "occasion", label: "Occasion", value: "festive" },
    ],
    variants: [
      {
        id: "p1-v-ivory",
        sku: "JAMDANI-STOLE-IVORY",
        label: "Ivory",
        price: { amount: 12500, currency: "BDT" },
        availability: "in_stock",
        attributes: [{ key: "color", label: "Color", value: "ivory" }],
      },
      {
        id: "p1-v-indigo",
        sku: "JAMDANI-STOLE-INDIGO",
        label: "Indigo",
        price: { amount: 13200, currency: "BDT" },
        availability: "low_stock",
        attributes: [{ key: "color", label: "Color", value: "indigo" }],
      },
      {
        id: "p1-v-maroon",
        sku: "JAMDANI-STOLE-MAROON",
        label: "Maroon",
        price: { amount: 13200, currency: "BDT" },
        availability: "out_of_stock",
        attributes: [{ key: "color", label: "Color", value: "maroon" }],
      },
    ],
  }),
  p({
    id: "p2",
    slug: "muslin-kurta-set",
    title: "Muslin & Raw Silk Kurta Set",
    description: "Two-piece kurta set. Size availability is variant-driven.",
    brandId: "brand-fixture-studio",
    categoryId: "cat-fashion",
    imageUrl: "/placeholders/product.svg",
    imageAlt: "Muslin kurta set",
    price: { amount: 18900, currency: "BDT" },
    availability: "low_stock",
    createdAt: "2026-11-01T00:00:00.000Z",
    benefits: ["Breathable muslin body", "Raw silk accent panels"],
    relatedProductIds: ["p1", "p11"],
    attributes: [
      { key: "fabric", label: "Fabric", value: "muslin" },
      { key: "occasion", label: "Occasion", value: "everyday" },
    ],
    variants: [
      {
        id: "p2-v-s",
        sku: "MUSLIN-KURTA-S",
        label: "S",
        price: { amount: 18900, currency: "BDT" },
        availability: "in_stock",
        attributes: [{ key: "size", label: "Size", value: "s" }],
      },
      {
        id: "p2-v-m",
        sku: "MUSLIN-KURTA-M",
        label: "M",
        price: { amount: 18900, currency: "BDT" },
        availability: "low_stock",
        attributes: [{ key: "size", label: "Size", value: "m" }],
      },
      {
        id: "p2-v-l",
        sku: "MUSLIN-KURTA-L",
        label: "L",
        price: { amount: 19900, currency: "BDT" },
        availability: "out_of_stock",
        attributes: [{ key: "size", label: "Size", value: "l" }],
      },
    ],
  }),
  p({
    id: "p3",
    slug: "lumina-acoustic-wireless",
    title: "Lumina Acoustic Wireless",
    description: "Compact wireless speaker. Compare attributes only when present on both products.",
    brandId: "brand-fixture-audio",
    categoryId: "cat-audio",
    imageUrl: "/placeholders/product.svg",
    imageAlt: "Wireless speaker",
    price: { amount: 28900, currency: "BDT" },
    availability: "in_stock",
    badges: ["Featured"],
    createdAt: "2026-09-15T00:00:00.000Z",
    benefits: ["Bluetooth connectivity (catalog)", "Desk-friendly footprint"],
    faqs: [
      {
        id: "p3-f1",
        question: "Does it include ANC?",
        answer: "Catalog attribute anc=false for this model.",
      },
    ],
    relatedProductIds: ["p4", "p12"],
    attributes: [
      { key: "connectivity", label: "Connectivity", value: "bluetooth" },
      { key: "anc", label: "Noise cancelling", value: "false" },
    ],
  }),
  p({
    id: "p4",
    slug: "commute-headphones",
    title: "Commute Headphones",
    description: "Over-ear headphones with catalog-marked noise cancelling.",
    brandId: "brand-fixture-audio",
    categoryId: "cat-audio",
    imageUrl: "/placeholders/product.svg",
    imageAlt: "Headphones",
    price: { amount: 14900, currency: "BDT" },
    availability: "in_stock",
    createdAt: "2026-11-10T00:00:00.000Z",
    benefits: ["ANC flagged in catalog", "Bluetooth pairing"],
    relatedProductIds: ["p3", "p5", "p12"],
    attributes: [
      { key: "connectivity", label: "Connectivity", value: "bluetooth" },
      { key: "anc", label: "Noise cancelling", value: "true" },
      { key: "battery_hours", label: "Battery hours", value: "30" },
    ],
    variants: [
      {
        id: "p4-v-black",
        sku: "COMMUTE-HP-BLACK",
        label: "Matte Black",
        price: { amount: 14900, currency: "BDT" },
        availability: "in_stock",
        attributes: [{ key: "color", label: "Color", value: "black" }],
      },
      {
        id: "p4-v-silver",
        sku: "COMMUTE-HP-SILVER",
        label: "Silver",
        price: { amount: 15900, currency: "BDT" },
        compareAtPrice: { amount: 17900, currency: "BDT" },
        availability: "low_stock",
        attributes: [{ key: "color", label: "Color", value: "silver" }],
      },
    ],
  }),
  p({
    id: "p5",
    slug: "studio-wired-monitors",
    title: "Studio Wired Monitors",
    description: "Wired monitors currently marked out of stock in fixtures.",
    brandId: "brand-fixture-audio",
    categoryId: "cat-audio",
    imageUrl: "/placeholders/product.svg",
    imageAlt: "Wired monitors",
    price: { amount: 9200, currency: "BDT" },
    availability: "out_of_stock",
    createdAt: "2026-08-01T00:00:00.000Z",
    relatedProductIds: ["p4", "p3"],
    attributes: [
      { key: "connectivity", label: "Connectivity", value: "wired" },
      { key: "anc", label: "Noise cancelling", value: "false" },
    ],
  }),
  p({
    id: "p6",
    slug: "stoneware-pour-over",
    title: "Stoneware Pour-Over & Carafe",
    brandId: "brand-fixture-home",
    categoryId: "cat-home",
    imageUrl: "/placeholders/product.svg",
    imageAlt: "Stoneware pour-over",
    price: { amount: 6400, currency: "BDT" },
    availability: "in_stock",
    createdAt: "2026-10-20T00:00:00.000Z",
    relatedProductIds: ["p7", "p8"],
    attributes: [{ key: "material", label: "Material", value: "stoneware" }],
  }),
  p({
    id: "p7",
    slug: "teak-lounge-chair",
    title: "Teakwood Curved Lounge Chair",
    brandId: "brand-fixture-home",
    categoryId: "cat-home",
    imageUrl: "/placeholders/product.svg",
    imageAlt: "Teak lounge chair",
    price: { amount: 45900, currency: "BDT" },
    availability: "low_stock",
    createdAt: "2026-07-12T00:00:00.000Z",
    relatedProductIds: ["p6", "p8"],
    attributes: [{ key: "material", label: "Material", value: "teak" }],
  }),
  p({
    id: "p8",
    slug: "brass-incense-tray",
    title: "Brass Incense Tray",
    brandId: "brand-fixture-home",
    categoryId: "cat-home",
    imageUrl: "/placeholders/product.svg",
    imageAlt: "Brass tray",
    price: { amount: 3200, currency: "BDT" },
    availability: "in_stock",
    createdAt: "2026-11-05T00:00:00.000Z",
    relatedProductIds: ["p6"],
    attributes: [{ key: "material", label: "Material", value: "brass" }],
  }),
  p({
    id: "p9",
    slug: "saffron-oud-extrait",
    title: "Saffron & Oud Extrait 50ml",
    brandId: "brand-fixture-parfum",
    categoryId: "cat-fragrance",
    imageUrl: "/placeholders/product.svg",
    imageAlt: "Extrait bottle",
    price: { amount: 9800, currency: "BDT" },
    availability: "in_stock",
    createdAt: "2026-09-01T00:00:00.000Z",
    relatedProductIds: ["p10"],
    attributes: [
      { key: "concentration", label: "Concentration", value: "extrait" },
    ],
  }),
  p({
    id: "p10",
    slug: "citrus-garden-edp",
    title: "Citrus Garden EDP 75ml",
    brandId: "brand-fixture-parfum",
    categoryId: "cat-fragrance",
    imageUrl: "/placeholders/product.svg",
    imageAlt: "EDP bottle",
    price: { amount: 7200, currency: "BDT" },
    availability: "unknown",
    createdAt: "2026-11-12T00:00:00.000Z",
    relatedProductIds: ["p9"],
    attributes: [
      { key: "concentration", label: "Concentration", value: "edp" },
    ],
  }),
  p({
    id: "p11",
    slug: "silk-office-set",
    title: "Office Silk Set",
    brandId: "brand-fixture-studio",
    categoryId: "cat-fashion",
    imageUrl: "/placeholders/product.svg",
    imageAlt: "Silk set",
    price: { amount: 21500, currency: "BDT" },
    availability: "in_stock",
    createdAt: "2026-11-14T00:00:00.000Z",
    relatedProductIds: ["p1", "p2"],
    attributes: [
      { key: "fabric", label: "Fabric", value: "silk" },
      { key: "occasion", label: "Occasion", value: "everyday" },
    ],
  }),
  p({
    id: "p12",
    slug: "compact-bt-earbuds",
    title: "Compact Bluetooth Earbuds",
    brandId: "brand-fixture-audio",
    categoryId: "cat-audio",
    imageUrl: "/placeholders/product.svg",
    imageAlt: "Earbuds",
    price: { amount: 5500, currency: "BDT" },
    availability: "in_stock",
    createdAt: "2026-10-28T00:00:00.000Z",
    relatedProductIds: ["p4", "p3"],
    attributes: [
      { key: "connectivity", label: "Connectivity", value: "bluetooth" },
      { key: "anc", label: "Noise cancelling", value: "false" },
    ],
  }),
];
