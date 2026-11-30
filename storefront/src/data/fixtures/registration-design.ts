/**
 * Design/11 Register.html — merchandising fixture for Design parity.
 */
import { registrationDesignMedia as m } from "./registration-design-media";

export const registrationDesignFixture = {
  panel: {
    imageUrl: m.craftPanel,
    liveBadge: "ShopMind AI Private Ledger",
    geo: "Dhaka • CTG • Global",
    eyebrow: "Private Atelier Circle",
    titleLead: "Uncompromising Craft.",
    titleAccent: "Tailored for You.",
    blurb:
      "Join our distinguished circle of patrons in Dhaka, Chittagong, and across the global diaspora. Enjoy climate-shielded logistics, unhurried open-box inspection, and bespoke concierge procurement.",
    features: [
      { label: "Climate Shield", value: "Bespoke Humidity Control" },
      { label: "Open-Box Audit", value: "Unhurried Courier Wait" },
    ],
    tierTitle: "Lumière Bengal",
    tierBlurb: "Registered Patron Privilege Tier",
    invite: "Invitation Level 01",
  },
  form: {
    enrollLabel: "Patron Enrollment",
    already: "Already enrolled?",
    signIn: "Sign In",
    signInHref: "/login",
    eyebrow: "New Patron Registration",
    title: "Begin Your Journey.",
    blurb:
      "Create your atelier account to unlock personal curations, tracked delivery telemetry, and seamless single-click checkouts.",
    nameLabel: "Full Name",
    nameHint: "(as per National ID / Trade Passport)",
    namePlaceholder: "e.g. Tanvir Ahmed Chowdhury",
    idLabel: "Work Email or Bangladesh Mobile (+880)",
    idPlaceholder: "e.g. tanvir@chittagongholdings.com or +880 1712-345678",
    passwordLabel: "Master Password",
    interestsLabel: "Areas of Primary Interest",
    interestsHint: "Optional Discovery Calibration",
    preferences: [
      { icon: "headphones", label: "Reference Audio" },
      { icon: "chair", label: "Architectural Living" },
      { icon: "luggage", label: "Vegetable-Tanned Leather" },
      { icon: "texture", label: "Tangail & Jamdani Silk" },
    ],
    submit: "Create Patron Account",
  },
  trust: [
    { icon: "lock", title: "Zero 3rd-Party", blurb: "Data Sharing" },
    { icon: "enhanced_encryption", title: "Cryptographic", blurb: "Session Vault" },
    { icon: "package_2", title: "Open-Box", blurb: "Doorstep Verify" },
    { icon: "support_agent", title: "24/7 Gulshan", blurb: "Atelier Concierge" },
  ],
} as const;

export type RegistrationDesignFixture = typeof registrationDesignFixture;
