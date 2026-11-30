/**
 * Design/06.Checkout.html — merchandising fixture for Design parity.
 * Visual Design only; not live inventory/delivery/payment facts.
 */
import { checkoutDesignMedia as m } from "./checkout-design-media";

export const checkoutDesignFixture = {
  steps: [
    { id: 1, label: "1. Information & Address", state: "done" as const },
    { id: 2, label: "2. Delivery Method", state: "active" as const },
    { id: 3, label: "3. Payment & Review", state: "upcoming" as const },
  ],
  continueAs: {
    title: "How would you like to continue?",
    stepHint: "Step 1 of 3",
    guest: {
      title: "Continue as Guest",
      body: "Fast, frictionless checkout. Real-time courier tracking sent via SMS & digital invoice to email.",
    },
    member: {
      title: "Sign In to Lumière Club",
      body: "Access saved concierge addresses, atelier credits, and 5% privilege reward points.",
    },
    memberPrompt: "Already an atelier member with active orders?",
    signInLabel: "Sign in to your account",
    signInHref: "/login",
  },
  contact: {
    title: "Contact Information",
    fullName: "Tanvir Ahmed Chowdhury",
    mobile: "01712 345678",
    email: "tanvir.chowdhury@atelier.com.bd",
    mobileHint: "Required for SMS delivery dispatch updates & courier coordination.",
    emailHint: "For digital invoice and escrow receipt.",
    mobileValid: "Valid BD Mobile format",
  },
  address: {
    title: "Where Should We Deliver?",
    placeTypes: ["Home", "Office", "Atelier / Studio"],
    recipient: "Tanvir Ahmed Chowdhury",
    divisions: ["Dhaka Division", "Chittagong Division", "Sylhet Division"],
    districts: ["Dhaka District", "Gazipur District", "Narayanganj District"],
    thanas: ["Gulshan", "Banani", "Dhanmondi", "Uttara"],
    area: "Gulshan-2 Diplomatic Zone / Road 79",
    street: "House 14/B, Road 79, Gulshan-2, Dhaka",
    flat: "Apartment 6-A (Lumière Heights)",
    postal: "1212",
    notes: "Please call upon arrival at the security gate. Fragile audio equipment in order.",
    saveLabel: "Save this address for future curations",
  },
  delivery: {
    title: "Delivery Speed & Velocity",
    vip: {
      title: "Gulshan 3-Hour White-Glove VIP Courier",
      badge: "Guaranteed Today",
      price: "FREE",
      struck: "৳150",
      body: "Order before 2:00 PM for doorstep delivery today by 5:30 PM. Handled in climate-controlled transit with zero-waste protective packaging.",
      waive: "✓ Fee waived for orders exceeding ৳3,500",
    },
    standard: {
      title: "Standard Nationwide Tracked Delivery",
      price: "FREE",
      body: "Delivery within 24–48 hours across Greater Dhaka & Nationwide. Real-time GPS tracking link provided upon courier handoff.",
    },
    billingSame: "Billing address is the same as delivery address",
  },
  payment: {
    title: "Choose Your Payment Method",
    escrowBadge: "Bank-Grade 256-Bit Escrow",
    escrowNote:
      "Funds are held in an authorized Bangladesh Bank escrow holding until doorstep verification and satisfaction.",
    online: {
      title: "Secure Online Payment",
      subtitle: "Instant confirmation via Bangladesh Bank authorized payment gateways & cards",
      recommended: "Recommended",
      systemsLabel: "Supported Payment Systems",
      gateways: [
        { name: "bKash", color: "#E2136E", tip: "1-Tap" },
        { name: "Nagad", color: "#F7941D" },
        { name: "Rocket", color: "#8C3494" },
        { name: "VISA" },
        { name: "Mastercard" },
        { name: "Amex" },
      ],
      info: "You will be securely redirected to the authorized PCI-DSS Level 1 payment gateway to complete OTP authentication. No card credentials or MFS PINs are stored on ShopMind AI servers.",
    },
    cod: {
      title: "Cash on Delivery (COD)",
      subtitle: "Pay with cash or mobile POS terminal when your package arrives",
      availability: "Available in Dhaka & CTG",
    },
  },
  consent: {
    prefix: "By placing this order, you agree to ShopMind AI's",
    links: [
      { label: "Terms of Service", href: "/terms" },
      { label: "Return & Exchange Policy", href: "/returns" },
      { label: "Privacy Protocol", href: "/privacy" },
    ],
    cta: "CONTINUE TO SECURE PAYMENT — ৳49,360",
    reassurances: [
      { icon: "lock", label: "256-Bit SSL Encrypted" },
      { icon: "published_with_changes", label: "14-Day Hassle-Free Returns" },
      { icon: "verified", label: "100% Authentic Guarantee" },
    ],
  },
  summary: {
    title: "Your Order Summary",
    countLabel: "3 items · 4 units",
    items: [
      {
        title: "Sony WH-1000XM5 Studio Wireless",
        meta: "Silver Platinum · Official 2-Year BD Warranty",
        price: "৳39,900",
        qty: "1x",
        note: "Immediate VIP Dispatch",
        noteTone: "emerald" as const,
        imageUrl: m.itemSony,
        imageAlt: "Sony wireless headphones silver platinum studio shot",
      },
      {
        title: "Tannery 1952 Minimalist Daypack",
        meta: 'Sand Khaki · Fits 16" MacBook Pro',
        price: "৳4,500",
        qty: "1x",
        note: "Handcrafted in Hazaribagh",
        noteTone: "muted" as const,
        imageUrl: m.itemDaypack,
        imageAlt: "Sand khaki canvas and leather laptop daypack",
      },
      {
        title: "Studio Dhaka Living Tactile Lamp",
        meta: "Matte Ivory · Linen Cord (Qty: 2)",
        price: "৳6,400",
        compareAt: "৳7,200",
        qty: "2x",
        note: "Seasonal bundle savings applied",
        noteTone: "secondary" as const,
        imageUrl: m.itemLamp,
        imageAlt: "Matte ivory ceramic table lamp",
      },
    ],
    promo: {
      code: "LUMIERE10",
      note: "-10% VIP Privilege discount on artisanal home goods",
      savings: "-৳640",
    },
    ledger: [
      { label: "Subtotal (3 items, 4 units)", amount: "৳50,800", tone: "default" as const },
      { label: "Lamp Seasonal Savings", amount: "-৳800", tone: "secondary" as const },
      { label: "Privilege Promo (LUMIERE10)", amount: "-৳640", tone: "primary" as const },
      {
        label: "White-Glove VIP Courier",
        badge: "Gulshan",
        amount: "FREE",
        struck: "৳150",
        tone: "shipping" as const,
      },
      {
        label: "Estimated VAT / AIT (0% at checkout)",
        amount: "৳0 (Inclusive)",
        tone: "vat" as const,
      },
    ],
    totalLabel: "Total Payable",
    totalHint: "All taxes and handling included",
    total: "৳49,360",
    saveBanner: "You are saving ৳1,440 on this curated order.",
  },
  promise: {
    title: "The ShopMind Promise",
    items: [
      {
        icon: "verified",
        title: "100% Authentic Atelier Guarantee",
        body: "Directly sourced from verified master craft houses and official warranty distributors.",
      },
      {
        icon: "payments",
        title: "Cash on Delivery Available",
        body: "Inspect physical sealed packages before settling payment at your residence.",
      },
      {
        icon: "published_with_changes",
        title: "14-Day Complimentary Exchange",
        body: "Hassle-free doorstep pickup within Dhaka Metropolitan for seamless sizing or shade swaps.",
      },
      {
        icon: "support_agent",
        title: "Dedicated VIP Concierge Support",
        body: "+880 9612 000 888 (Daily 9 AM – 11 PM)",
        bodyTone: "primary" as const,
      },
    ],
  },
};

export type CheckoutDesignFixture = typeof checkoutDesignFixture;
