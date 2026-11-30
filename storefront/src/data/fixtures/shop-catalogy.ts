/**
 * DEVELOPMENT DESIGN FIXTURE — Catalogy.html visual parity; not live inventory/SLA claims.
 */
import type { AvailabilityStatus } from "@/types/catalog";
import { shopMedia } from "@/data/fixtures/shop-media";

export type ShopCatalogyProduct = {
  id: string;
  slug: string;
  title: string;
  brand: string;
  price: number;
  compareAtPrice?: number;
  /** Only rendered when the catalog provides review data. */
  rating?: number;
  reviewCount?: number;
  imageUrl: string;
  imageAlt: string;
  badges?: string[];
  metaLabel?: string;
  colors?: string[];
  categorySlug: string;
  /** Stock status from the catalog API; omitted for design-only items. */
  availability?: AvailabilityStatus;
  availabilityLabel?: string;
};

export type ShopCatalogyCategory = {
  id: string;
  slug: string;
  title: string;
  imageUrl: string;
  count: number;
};

export type ShopCatalogyPairing = {
  title: string;
  subtitle: string;
  price: number;
  imageUrl: string;
  imageAlt: string;
};

export type ShopCatalogyTrustPoint = {
  title: string;
  description: string;
};

export type ShopCatalogyRecentItem = {
  brand: string;
  title: string;
  price: number;
  imageUrl: string;
  imageAlt: string;
};

export const shopCatalogyFixture = {
  totalItems: 128,

  hero: {
    eyebrow: "The ShopMind Edit",
    title: "Discover Something Extraordinary.",
    titleEmphasis: "Extraordinary",
    description:
      "Thoughtfully selected essentials, artisanal masterpieces from across Bengal, and contemporary audio sanctuaries—orchestrated through anticipatory intelligence.",
    chips: [
      "Gulshan & Banani 3-Hour Express Active",
      "100% Genuine Atelier Sourcing",
    ],
    montage: [
      {
        label: "Heritage Weaves",
        title: "Dhaka Jamdani & Silk",
        imageUrl: shopMedia.editorialJamdani,
        imageAlt:
          "Close up photograph of exquisite ivory and gold handwoven Dhaka Jamdani silk textile with geometric heritage motifs draped softly in natural morning light, luxury South Asian atelier aesthetic.",
      },
      {
        label: "Acoustic Precision",
        title: "High-Craft Audio",
        imageUrl: shopMedia.editorialAudio,
        imageAlt:
          "Architectural minimalist living room corner in Dhaka featuring precision Danish audio equipment Bang and Olufsen speaker on warm teakwood plinth with architectural shadow play.",
      },
    ],
  },

  categories: [
    {
      id: "cat-all",
      slug: "all-disciplines",
      title: "All Disciplines",
      imageUrl: shopMedia.editorialJamdani,
      count: 128,
    },
    {
      id: "cat-fashion",
      slug: "fashion-silks",
      title: "Fashion & Silks",
      imageUrl: shopMedia.catFashion,
      count: 42,
    },
    {
      id: "cat-audio",
      slug: "audiophile-tech",
      title: "Audiophile & Tech",
      imageUrl: shopMedia.catAudio,
      count: 28,
    },
    {
      id: "cat-home",
      slug: "artisanal-home",
      title: "Artisanal Home",
      imageUrl: shopMedia.catHome,
      count: 31,
    },
    {
      id: "cat-fragrance",
      slug: "botanical-perfumery",
      title: "Botanical Perfumery",
      imageUrl: shopMedia.catFragrance,
      count: 15,
    },
    {
      id: "cat-accessories",
      slug: "curated-accessories",
      title: "Curated Accessories",
      imageUrl: shopMedia.catLeather,
      count: 12,
    },
  ] satisfies ShopCatalogyCategory[],

  aiBar: {
    title: "Looking for something specific? Ask ShopMind Concierge.",
    description:
      "Semantic AI search parses natural language, fabric preferences, acoustic specs, or room aesthetics.",
    contextChip: "Bengali & English Context Aware",
    placeholder:
      "e.g. 'Breathable organic silk for warm Dhaka evenings under ৳20,000' or 'Wireless audio with wooden accents'...",
    tryAskingLabel: "Try asking:",
    promptChips: [
      "Minimalist home decor under ৳10,000",
      "Noise-cancelling headphones for Dhaka traffic",
      "Breathable linen panjabi for summer soirée",
      "Studio desk DAC & audiophile monitors",
    ],
  },

  toolbar: {
    showingLabel: "Showing 1–12 of 128 curated pieces",
    vaultLabel: "Catalog Live Vault",
    activeFilters: [
      "In Stock (Dhaka Hub)",
      "Price: ৳2,000 – ৳60,000",
      "Rating: 4.5+ ★",
      "Express Gulshan Dispatch",
    ],
  },

  products: [
    {
      id: "prod-sony-xm5",
      slug: "sony-wh-1000xm5",
      title: "Sony WH-1000XM5 Wireless Noise Cancelling Headphones",
      brand: "Sony Maison",
      price: 39900,
      compareAtPrice: 44900,
      rating: 4.8,
      reviewCount: 248,
      imageUrl: shopMedia.productSonyXm5,
      imageAlt:
        "Sony WH1000XM5 wireless noise cancelling headphones in silver resting elegantly on a minimalist architectural stand, luxury studio softbox lighting.",
      badges: ["Atelier Winner", "11% OFF"],
      colors: ["#E3E2E0", "#171717", "#1b2b48"],
      categorySlug: "audiophile-tech",
    },
    {
      id: "prod-beosound-a1",
      slug: "beosound-a1-2nd-gen",
      title: "Beosound A1 2nd Gen Waterproof Portable Speaker",
      brand: "B&O Nordic",
      price: 34500,
      rating: 4.9,
      reviewCount: 86,
      imageUrl: shopMedia.productBeosoundA1,
      imageAlt:
        "Bang and Olufsen Beosound A1 waterproof speaker in natural brushed aluminum sitting beside a stone fountain, warm Nordic design aesthetic.",
      badges: ["Danish Craft"],
      colors: ["#d8d8d8", "#d4af37"],
      categorySlug: "audiophile-tech",
    },
    {
      id: "prod-jamdani-stole",
      slug: "heritage-jamdani-stole-obsidian-zari",
      title: "Heritage Jamdani Stole in Obsidian & Real Zari Gold",
      brand: "Aarong Atelier",
      price: 16800,
      rating: 4.9,
      reviewCount: 112,
      imageUrl: shopMedia.productJamdaniStole,
      imageAlt:
        "Traditional luxury Bangladeshi Jamdani stole folded in an artisanal boutique in Dhaka, fine zari thread work in gold over deep charcoal black silk fabric.",
      badges: ["Handcrafted Heritage"],
      metaLabel: "100% Silk",
      categorySlug: "fashion-silks",
    },
    {
      id: "prod-klipsch-three",
      slug: "klipsch-the-three-plus-walnut",
      title: "The Three Plus Walnut Hi-Res Audio Tabletop System",
      brand: "Klipsch Audio",
      price: 42000,
      rating: 4.7,
      reviewCount: 43,
      imageUrl: shopMedia.productKlipschThree,
      imageAlt:
        "Klipsch The Three Plus walnut high resolution tabletop stereo speaker with tactile spun metal switches and woven grille cloth.",
      badges: ["Acoustic Icon"],
      metaLabel: "Walnut Wood",
      categorySlug: "audiophile-tech",
    },
    {
      id: "prod-teak-chair",
      slug: "teakwood-curved-lounge-chair",
      title: "Teakwood Curved Lounge Chair & Woven Cane",
      brand: "Studio Dhaka Woodworks",
      price: 34000,
      rating: 4.9,
      reviewCount: 38,
      imageUrl: shopMedia.productTeakChair,
      imageAlt:
        "Handcrafted curved teakwood lounge chair with handwoven cane webbing backrest in an upscale Dhaka apartment with tropical plants.",
      badges: ["Made to Order"],
      metaLabel: "Chittagong Teak",
      categorySlug: "artisanal-home",
    },
    {
      id: "prod-oud-perfume",
      slug: "saffron-wild-oud-extrait",
      title: "Saffron & Wild Oud Extrait de Parfum (50ml)",
      brand: "Sylhet Parfums",
      price: 7200,
      compareAtPrice: 8500,
      rating: 4.8,
      reviewCount: 94,
      imageUrl: shopMedia.productOudPerfume,
      imageAlt:
        "Luxury heavy amber perfume bottle with pure gold cap and artisanal Bengali label lying on raw silk fabric, dramatic studio chiaroscuro lighting.",
      badges: ["Artisanal Perfumery", "15% OFF"],
      metaLabel: "Pure Extrait",
      categorySlug: "botanical-perfumery",
    },
    {
      id: "prod-brass-incense",
      slug: "pure-cast-brass-temple-incense-burner",
      title: "Pure Cast Brass Temple Incense Burner Vessel",
      brand: "Aromas of Bengal",
      price: 3200,
      rating: 4.7,
      reviewCount: 61,
      imageUrl: shopMedia.productBrassIncense,
      imageAlt:
        "Traditional Bengal solid brass bell-metal incense urn burner resting on a dark slate surface with subtle scented smoke swirling upwards.",
      metaLabel: "Dhamrai Brass",
      categorySlug: "artisanal-home",
    },
    {
      id: "prod-sennheiser-momentum-4",
      slug: "sennheiser-momentum-4-wireless",
      title: "Momentum 4 Wireless Studio (60hr Battery)",
      brand: "Sennheiser",
      price: 37500,
      rating: 4.8,
      reviewCount: 156,
      imageUrl: shopMedia.productSennheiserMomentum4,
      imageAlt:
        "Sennheiser Momentum 4 wireless headphones white and copper edition placed gracefully on a light stone block with soft shadows.",
      metaLabel: "White/Copper",
      categorySlug: "audiophile-tech",
    },
    {
      id: "prod-marshall-stanmore",
      slug: "marshall-stanmore-iii",
      title: "Stanmore III Bluetooth Home Speaker",
      brand: "Marshall Maison",
      price: 49500,
      rating: 4.8,
      reviewCount: 119,
      imageUrl: shopMedia.productMarshallStanmore,
      imageAlt:
        "Marshall Stanmore III Bluetooth speaker in vintage cream leatherette with brass script logo placed on a mid-century wooden credenza.",
      metaLabel: "Cream / Brass",
      categorySlug: "audiophile-tech",
    },
    {
      id: "prod-leather-wallet",
      slug: "pure-vachetta-hand-stitched-cardholder",
      title: "Pure Vachetta Hand-Stitched Cardholder",
      brand: "Tannery 1952",
      price: 2100,
      rating: 4.9,
      reviewCount: 77,
      imageUrl: shopMedia.productLeatherWallet,
      imageAlt:
        "Hand stitched natural vegetable tanned leather slim cardholder wallet showing clean saddle stitching on linen cloth.",
      metaLabel: "Full Grain",
      categorySlug: "curated-accessories",
    },
    {
      id: "prod-bio-serum",
      slug: "niacinamide-rice-water-bio-serum",
      title: "Niacinamide & Rice Water Bio-Serum",
      brand: "Aarong Earth Labs",
      price: 2450,
      rating: 4.8,
      reviewCount: 310,
      imageUrl: shopMedia.productBioSerum,
      imageAlt:
        "Minimalist frosted dropper bottle with botanical niacinamide facial serum surrounded by water drops and jasmine petals.",
      metaLabel: "Cold Pressed",
      categorySlug: "botanical-perfumery",
    },
    {
      id: "prod-mojari",
      slug: "hand-stitched-leather-mojari",
      title: "Hand-Stitched Leather Mojari Slippers",
      brand: "Khaadi Atelier Men",
      price: 4800,
      rating: 4.6,
      reviewCount: 52,
      imageUrl: shopMedia.productMojari,
      imageAlt:
        "Traditional luxury men leather mojari slippers with subtle brass wire thread work placed on an antique Bengali Persian rug.",
      metaLabel: "Camel Leather",
      categorySlug: "curated-accessories",
    },
  ] satisfies ShopCatalogyProduct[],

  aiEnsemble: {
    eyebrow: "ShopMind AI Intelligent Curation",
    title: "Curated Acoustic & Summer Ensemble",
    quote: '"Harmonizing noise-cancelling tech with breathable summer cottons."',
    bundleNote:
      "Complete the ensemble and save ৳2,000 on algorithmic package privilege.",
    bundleCta: "Add Recommended Trio — ৳21,900",
    bundlePrice: 21900,
  },

  pairings: [
    {
      title: "AudioQuest DragonFly DAC",
      subtitle: "Pairs with Sony XM5",
      price: 11200,
      imageUrl: shopMedia.pairingDragonflyDac,
      imageAlt:
        "AudioQuest DragonFly USB DAC portable headphone amplifier on a sleek minimal glass desk.",
    },
    {
      title: "Tailored Slate Linen Kurta",
      subtitle: "100% Breathable Flax",
      price: 6200,
      imageUrl: shopMedia.pairingLinenKurta,
      imageAlt:
        "Slate gray organic washed linen kurta on an atelier mannequin with mother of pearl buttons.",
    },
    {
      title: "Walnut Headphone Stand",
      subtitle: "Desk Architecture",
      price: 4500,
      imageUrl: shopMedia.pairingHeadphoneStand,
      imageAlt:
        "Solid dark walnut headphone stand with curved steel armature sitting on an architect's desk.",
    },
  ] satisfies ShopCatalogyPairing[],

  editorialBreak: {
    eyebrow: "Editorial Perspective",
    title: "Where Craftsmanship Meets Everyday Clarity.",
    description:
      "Every item in the ShopMind catalogue is vetted for authentic provenance, artisanal integrity, and longevity in subtropical climates.",
    ctaLabel: "Explore the Atelier Lookbook",
    imageUrl: shopMedia.editorialBreak,
    imageAlt:
      "Expansive panoramic shot of a Dhaka penthouse interior blending authentic Bengal terracotta tiles, woven canework, and high-end acoustic installations in golden afternoon sunlight.",
  },

  recent: {
    eyebrow: "Personal Memory",
    title: "Your Recent Discoveries",
    items: [
      {
        brand: "Sony Maison",
        title: "WH-1000XM5",
        price: 39900,
        imageUrl: shopMedia.recentSonyXm5,
        imageAlt: "Sony WH1000XM5 headphones silver thumbnail shot on stone.",
      },
      {
        brand: "B&O Nordic",
        title: "Beosound A1",
        price: 34500,
        imageUrl: shopMedia.recentBeosoundA1,
        imageAlt: "Bang and Olufsen Beosound A1 portable speaker thumbnail.",
      },
      {
        brand: "Aarong Atelier",
        title: "Heritage Jamdani",
        price: 16800,
        imageUrl: shopMedia.recentJamdani,
        imageAlt: "Dhaka Jamdani stole folded pattern thumbnail.",
      },
      {
        brand: "Studio Dhaka",
        title: "Lounge Chair",
        price: 34000,
        imageUrl: shopMedia.recentTeakChair,
        imageAlt: "Teakwood chair minimal armrest detail thumbnail.",
      },
    ] satisfies ShopCatalogyRecentItem[],
  },

  trustPoints: [
    {
      title: "100% Atelier Stock",
      description: "Verified authenticity directly from artisans & makers.",
    },
    {
      title: "White-Glove Dhaka",
      description: "3-hour courier dispatch to Gulshan, Banani, Baridhara.",
    },
    {
      title: "Protected Escrow",
      description: "Seamless settlement via bKash, Nagad, or Amex.",
    },
    {
      title: "VIP Concierge Care",
      description: "24/7 dedicated support for luxury commissions.",
    },
  ] satisfies ShopCatalogyTrustPoint[],
} as const;
