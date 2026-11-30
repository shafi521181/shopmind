import type { PaymentMethodOption, ShippingMethod } from "@/types/checkout";

export const fixtureShippingMethods: ShippingMethod[] = [
  {
    id: "standard",
    label: "Standard delivery",
    description: "Fixture estimate for major cities.",
    fee: { amount: 80, currency: "BDT" },
    etaLabel: "2–4 days (fixture)",
  },
  {
    id: "express",
    label: "Express delivery",
    description: "Faster fixture option where available.",
    fee: { amount: 150, currency: "BDT" },
    etaLabel: "1–2 days (fixture)",
  },
  {
    id: "pickup_point",
    label: "Pickup point",
    description: "Collect from a designated point — fee confirmed by catalog/API later.",
    fee: { amount: 0, currency: "BDT" },
    etaLabel: "Ready notice by SMS (fixture)",
  },
];

export const fixturePaymentMethods: PaymentMethodOption[] = [
  {
    id: "cod",
    label: "Cash on delivery",
    description: "Pay when your order arrives. Collection is not the same as payment settled online.",
  },
  {
    id: "online",
    label: "Online payment",
    description: "Redirect/hosted payment is not processed in the browser. Status stays pending until the server confirms.",
  },
];
