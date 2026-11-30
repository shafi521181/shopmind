/**
 * Design/order_confirmation.html — merchandising fixture for Design parity.
 */
import { orderConfirmationDesignMedia as m } from "./order-confirmation-design-media";

export const orderConfirmationDesignFixture = {
  orderRef: "SM-2026-001284",
  breadcrumb: [
    { label: "Atelier Storefront", href: "/" as string | null },
    { label: "Checkout Confirmation", href: "/checkout" as string | null },
    { label: "SM-2026-001284", href: null },
  ],
  eyebrow: "ORDER CONFIRMED · SM-2026-001284",
  title: "Thank You. Your Order Is on Its Way to Becoming Yours.",
  intro:
    "We have received your order and initiated white-glove atelier preparation. Real-time courier telemetry and dispatch receipts have been sent via SMS to +880 01712 345678.",
  meta: {
    dateLabel: "Order Date",
    date: "11 November 2026",
    time: "11:24 AM BST",
    paymentLabel: "Payment Method",
    payment: "Cash on Delivery",
    paymentNote: "Doorstep POS / bKash / Cash",
    statusLabel: "Payment Status",
    status: "UNPAID · Due on Doorstep Arrival",
    fulfillLabel: "Fulfillment State",
    fulfill: "Preparing in Atelier",
  },
  trackCta: "Track Your Order",
  invoiceCta: "Download Official Invoice (PDF)",
  browseCta: "Continue Browsing Atelier",
  browseHref: "/shop",
  items: {
    title: "Curated Pieces in this Order",
    blurb: "3 exclusive acquisitions packaged in custom climate-sealed cases",
    badge: "3 Items · 4 Units",
    lines: [
      {
        imageUrl: m.sony,
        imageAlt: "Sony WH-1000XM5 wireless headphones on stone pedestal",
        title: "Sony WH-1000XM5 Studio Wireless Headphones",
        price: "৳39,900",
        meta: "Silver Platinum · Official 2-Year BD Warranty & Concierge Care",
        qty: "1",
        sealIcon: "verified",
        seal: "Atelier Serialized Authenticity Guarantee",
        savingsBadge: null as string | null,
        unitNote: null as string | null,
      },
      {
        imageUrl: m.daypack,
        imageAlt: "Tannery 1952 minimalist daypack in sand khaki",
        title: "Tannery 1952 Minimalist Daypack & Laptop Rucksack",
        price: "৳4,500",
        meta: 'Sand Khaki · Fits 16" MacBook Pro · Handcrafted in Hazaribagh',
        qty: "1",
        sealIcon: "handyman",
        seal: "Hand-stitched full grain finish",
        savingsBadge: null,
        unitNote: null,
      },
      {
        imageUrl: m.lamp,
        imageAlt: "Studio Dhaka ceramic table lamp matte ivory",
        title: "Studio Dhaka Living Form & Tactile Ceramic Table Lamp",
        price: "৳6,400",
        meta: "Matte Ivory · Double fired stoneware · Warm 2700K integrated LED",
        qty: "2 units",
        sealIcon: "nest_eco_leaf",
        seal: "Sustainably packaged in honeycomb pulp",
        savingsBadge: "Seasonal Atelier Bundle Savings Applied",
        unitNote: "৳3,200 each",
      },
    ],
  },
  delivery: {
    title: "Delivery & Courier Dispatch Details",
    blurb: "High-priority diplomatic courier service with live geolocation",
    eta: "Today by 5:30 PM",
    recipientLabel: "Recipient",
    recipient: "Tanvir Ahmed Chowdhury",
    recipientContact: "+880 01712 345678 · tanvir.chowdhury@atelier.com.bd",
    destLabel: "Delivery Destination",
    addressLines: [
      "Apartment 6-A (Lumière Heights), House 14/B, Road 79",
      "Gulshan-2 Diplomatic Zone, Dhaka 1212, Bangladesh",
    ],
    tierLabel: "Courier Tier & Spec",
    tier: "Gulshan 3-Hour White-Glove VIP Courier",
    tierNote:
      "Guaranteed Doorstep Delivery Today by 5:30 PM · Climate-controlled shockproof transit",
    gateTitle: "Gate / Concierge Security Notes",
    gateNote:
      '"Please call upon arrival at the security gate. Fragile audio equipment in order."',
  },
  roadmap: {
    title: "What Happens Next?",
    blurb: "From our cleanroom atelier to your doorstep in Gulshan-2",
    steps: [
      {
        state: "done" as const,
        title: "Step 1: Order Confirmed & Allocation",
        time: "Completed today · 11:24 AM",
        body: "Inventory reserved from the Dhanmondi Central Vault. Payment protocol initialized as Cash on Delivery with doorstep POS terminal allocation.",
      },
      {
        state: "active" as const,
        title: "Step 2: Atelier Quality Inspection & Packaging",
        time: "In Progress",
        body: "Undergoing high-fidelity acoustic check, physical finish verification, bespoke linen wrapping, and dual-layer holographic tamper sealing.",
      },
      {
        state: "upcoming" as const,
        n: "3",
        title: "Step 3: White-Glove VIP Courier Handover",
        time: "Scheduled for 2:30 PM today",
        body: "Dedicated motorcycle courier with temperature-regulated carrier case departs from Gulshan Hub. Real-time telemetry tracking link dispatched via SMS.",
      },
      {
        state: "upcoming" as const,
        n: "4",
        title: "Step 4: Doorstep White-Glove Delivery & Inspection",
        time: "Expected today by 5:30 PM",
        body: "Personal concierge presents your package for open-box seal confirmation. Settle ৳49,360 via Cash, Card, or bKash scanning at the doorstep.",
      },
    ],
  },
  summary: {
    title: "Order Summary & Total",
    rows: [
      { label: "Subtotal (3 items, 4 units)", value: "৳50,800", tone: "default" as const },
      {
        label: "Atelier Living Bundle Savings",
        value: "-৳800",
        tone: "secondary" as const,
        icon: "savings",
      },
      {
        label: "Privilege Promo (LUMIERE10)",
        value: "-৳640",
        tone: "secondary" as const,
      },
      {
        label: "Gulshan 3-Hour VIP Delivery",
        value: "Free (Order > ৳3,500)",
        tone: "free" as const,
      },
      {
        label: "Bangladesh VAT & AIT",
        value: "৳0 (Inclusive)",
        tone: "muted" as const,
      },
    ],
    totalLabel: "Total Payable on Doorstep",
    total: "৳49,360",
    totalNote: "No prepayment made · Settlement required upon handover",
    savingsBanner: "You saved ৳1,440 on this curated acquisition.",
  },
  paymentTerms: {
    title: "Doorstep Payment Terms",
    bodyBefore: "Please keep ",
    amount: "৳49,360",
    bodyAfter:
      " in cash or ready your bKash / POS card for contactless scanning with the delivery concierge upon open-box review.",
  },
  notifications: {
    title: "Notification Telemetry",
    sms: "Live SMS Dispatch Updates",
    smsStatus: "Active (+880 01712...)",
    email: "Digital Escrow Invoice",
    emailStatus: "Sent to Email",
    whatsapp: "WhatsApp Telemetry",
  },
  support: {
    title: "Need Concierge Assistance?",
    body: "Your personal shopping associate is standing by for courier adjustments, packaging inquiries, or scheduling modifications.",
    phone: "+880 9612 000 888 (24/7 Priority)",
    phoneHref: "tel:+8809612000888",
    chat: "Open Concierge Chat",
    modify: "Modify Delivery Gate Instructions",
    cancel: "Cancel Order Before Dispatch (within 48 mins)",
  },
} as const;

export type OrderConfirmationDesignFixture = typeof orderConfirmationDesignFixture;
