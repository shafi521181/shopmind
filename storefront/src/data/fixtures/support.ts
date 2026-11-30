import type { FaqItem, HelpCategory, SupportChannel } from "@/types/content";
import { footerContact } from "@/config/navigation";

export const verifiedSupportChannels: SupportChannel[] = [
  {
    id: "email",
    label: "Email support",
    href: `mailto:${footerContact.email}`,
    detail: footerContact.email,
    verified: true,
  },
  {
    id: "phone",
    label: "Phone",
    href: `tel:${footerContact.phone.replace(/\s+/g, "")}`,
    detail: `${footerContact.phone} · ${footerContact.note}`,
    verified: true,
  },
  {
    id: "help",
    label: "Help center",
    href: "/help",
    detail: "Self-serve FAQs and order help",
    verified: true,
  },
  {
    id: "ai",
    label: "ShopMind AI",
    href: "/ai",
    detail: "Assistance only — escalate to human support anytime",
    verified: true,
  },
];

export const helpCategories: HelpCategory[] = [
  {
    id: "orders",
    title: "Orders & tracking",
    description: "Track shipments, payment status, and delivery updates.",
    href: "/orders/track",
  },
  {
    id: "returns",
    title: "Returns & refunds",
    description: "Policy windows and how to start a return.",
    href: "/policies/returns",
  },
  {
    id: "shipping",
    title: "Shipping",
    description: "Delivery options and expectations.",
    href: "/policies/shipping",
  },
  {
    id: "account",
    title: "Account & login",
    description: "Sign-in, password reset, and profile help.",
    href: "/help/faq?q=password",
  },
  {
    id: "corporate",
    title: "Corporate / bulk",
    description: "RFQ and procurement inquiries.",
    href: "/corporate",
  },
];

export const faqItems: FaqItem[] = [
  {
    id: "faq-track",
    question: "How do I track my order?",
    answer:
      "Use Track order with your order reference and the email used at checkout. We never show another customer’s order.",
    tags: ["track", "order", "shipment"],
    category: "Orders",
  },
  {
    id: "faq-cod",
    question: "Is cash on delivery the same as paid?",
    answer:
      "No. COD pending collection is separate from online payment settled status.",
    tags: ["cod", "payment"],
    category: "Orders",
  },
  {
    id: "faq-return",
    question: "What is the return window?",
    answer:
      "Return windows follow the published Returns policy document. Live exceptions must come from CMS/API.",
    tags: ["return", "refund"],
    category: "Returns",
  },
  {
    id: "faq-password",
    question: "I forgot my password",
    answer: "Use Forgot password on the sign-in page. Reset links expire for security.",
    tags: ["password", "login", "account"],
    category: "Account",
  },
  {
    id: "faq-ai",
    question: "Can ShopMind AI replace human support?",
    answer:
      "No. AI assists shopping and can escalate to human support. Product facts must come from catalog/policy data.",
    tags: ["ai", "support", "escalate"],
    category: "Support",
  },
  {
    id: "faq-bulk",
    question: "How do corporate bulk orders work?",
    answer:
      "Submit an RFQ on the Corporate page. Confirmation appears only after the request is accepted by the backend/adapter.",
    tags: ["corporate", "bulk", "rfq"],
    category: "Corporate",
  },
];
