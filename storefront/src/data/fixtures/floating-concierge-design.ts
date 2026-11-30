/**
 * Design/contextual_floating_ai_shopping_concierge_assistant.html — Design parity fixture.
 */
import { floatingConciergeDesignMedia as m } from "./floating-concierge-design-media";

export const floatingConciergeDesignFixture = {
  backdrop: {
    badge: "Dhaka Atelier Edit",
    curatedFor: "Curated for",
    patron: "Ayesha Rahman",
    locale: "Gulshan-2",
    courier: "Same-Day Courier Active",
    reserve: "Bespoke Concierge Reserve",
    heroEyebrow: "Acoustic Engineering & Artisanal Living",
    heroTitle: "Better Finds.",
    heroTitleAccent: "Better Prices.",
    heroBody:
      "Fine studio listening paired with vegetable-tanned artisanal leather goods. Sourced directly from bespoke international ateliers and verified Dhaka guilds.",
    heroCtaPrimary: "Explore Acoustic Suite",
    heroCtaSecondary: "Artisanal Leather Guild",
    heroImageUrl: m.hero,
    heroImageAlt:
      "High-end editorial studio product shot of Sony WH-1000XM5 wireless headphones in sleek silver platinum finish, resting gracefully on a hand-stitched deep tobacco vegetable-tanned full-grain leather desk mat. Minimalist luxury styling, warm ambient daylight casting soft natural shadows, South Asian architectural touches in the blurred ivory backdrop.",
    heroStock: "Sony WH-1000XM5 Platinum Edition · In Stock",
    gridEyebrow: "Recommended for your Residence",
    gridTitle: "Curated Guild Masterpieces",
    viewAll: "View 48 Curations",
    products: [
      {
        imageUrl: m.bwPx7,
        imageAlt:
          "Bowers and Wilkins Px7 S2e premium over-ear wireless headphones in warm anthracite finish with subtle gold metallic detailing, captured from a dramatic editorial angle on a raw limestone block.",
        category: "High-Fidelity Guild",
        categoryTone: "primary" as const,
        name: "B&W Px7 S2e",
        price: "৳46,500",
      },
      {
        imageUrl: m.travelCaddy,
        imageAlt:
          "Artisanal hand-tooled calfskin passport folio and headphone traveling case in caramel brown with brass magnetic hardware, shot in warm diffused atelier sunlight.",
        category: "Heritage Leather",
        categoryTone: "secondary" as const,
        name: "Atelier Travel Caddy",
        price: "৳14,200",
      },
      {
        imageUrl: m.diffuser,
        imageAlt:
          "Modern sculptural ceramic desk ambient diffuser in matte off-white chalk finish with delicate steam vapor rising subtly against a soft linen background.",
        category: "Sensory Living",
        categoryTone: "muted" as const,
        name: "Chittagong Clay Diffuser",
        price: "৳6,800",
      },
      {
        imageUrl: m.mania,
        imageAlt:
          "Devialet Mania portable high-fidelity smart speaker in opulent deep forest green with gold trim, standing on a polished dark teak wood dining surface.",
        category: "Autonomous Sound",
        categoryTone: "primary" as const,
        name: "Devialet Mania Emerald",
        price: "৳112,000",
      },
    ],
  },
  drawer: {
    title: "ShopMind AI",
    badge: "Concierge",
    subtitle: "Autonomous Shopping Advisor · Dhaka Hub",
    studioLabel: "Studio",
    studioHref: "/ai",
    contextBrowsing: "Browsing:",
    contextCategory: "Audio & High-Fidelity Acoustics",
    contextLocale: "Gulshan-2 Sync",
    greeting:
      "Good afternoon, Ayesha. How may I assist your curation today? I can evaluate acoustic performance, compare atelier craftsmanship, or check real-time stock across Greater Dhaka.",
    greetingName: "Ayesha",
    greetingTime: "Lumière Engine · 14:02",
    promptsLabel: "Contextual Discovery Prompts",
    prompts: [
      "What is the difference between XM5 and XM4?",
      "Show wireless headphones under ৳20,000",
      "আজকের সেরা ফ্ল্যাশ সেল অফারগুলো কী?",
      "Check status of Order #SM-2026-001284",
    ],
    userMessage: "Which headphones are best for high humidity during Dhaka monsoon?",
    userTime: "You · 14:04",
    reply:
      "For Dhaka’s monsoon humidity (80%+ RH), synthetic protein leather and sweat-resistant acoustic mesh survive significantly better than natural untreated sheepskin.",
    product: {
      imageUrl: m.xm5Card,
      imageAlt:
        "Detailed close-up studio shot of Sony WH-1000XM5 wireless headphones in sleek platinum silver, showing ergonomic soft-fit synthetic protein earcups and clean headband geometry.",
      badge: "Top Match",
      archive: "Acoustic Benchmark",
      name: "Sony WH-1000XM5 Studio",
      price: "৳39,900",
      comparePrice: "৳42,500",
      save: "Save ৳2,600",
      stock: "Monsoon Humidity Tested · Synthetic Soft-Fit",
      bagCta: "Add to Bag",
      compareCta: "Compare",
      comparePeer: "Compare against B&W Px7 S2e",
      vault: "Available in Banani Vault",
    },
    replyMeta: "Lumière Engine · Verified Dhaka Climate Guide",
    composerPlaceholder: "Ask Lumière AI anything or attach image...",
    trust: "Encrypted & Authorized Post-Purchase Sync",
    protocol: "Bespoke Protocol v4.2",
  },
} as const;
