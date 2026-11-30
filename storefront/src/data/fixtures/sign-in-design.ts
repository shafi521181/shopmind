/**
 * Design/11. Login.html — merchandising fixture for Design parity.
 */
import { signInDesignMedia as m } from "./sign-in-design-media";

export const signInDesignFixture = {
  panel: {
    imageUrl: m.cinematic,
    badge: "Bespoke Atelier System",
    geo: "Dhaka • Geneva • London",
    titleLead: "Discover More.",
    titleAccent: "Decide Better.",
    blurb:
      "A more thoughtful, considered approach to modern commerce. Your personalized curations, climate-controlled orders, and concierge preferences await.",
    statusLeft: "Active Microclimate Telemetry",
    statusRight: "Private Suite Tier",
    location: "Lumière Atelier • Gulshan Diplomatic Enclave, Dhaka",
    ref: "AUT-2025.04",
  },
  form: {
    backLabel: "Return to Atelier Curation",
    backHref: "/",
    portal: "Authentication • Patron Portal",
    title: "Welcome Back.",
    blurb:
      "Sign in to access your curated orders, personal wishlist, and VIP concierge assistance.",
    idLabel: "Email Address or Verified Mobile (+880)",
    idPlaceholder: "e.g. tanvir.chowdhury@atelier.com.bd or 01712-345678",
    passwordLabel: "Password",
    forgotHref: "/forgot-password",
    forgotLabel: "Forgot Password?",
    remember: "Remember this device for 30 days",
    otpLabel: "Sign in with OTP",
    otpHref: "/login",
    submitIdle: "Sign In to Your Account",
    submitVerifying: "Verifying Handshake...",
    submitGranted: "Access Granted. Redirecting...",
    divider: "or continue with verified credentials",
    registerPrompt: "New to ShopMind AI?",
    registerCta: "Create an Atelier Account",
    registerHref: "/register",
    benefits: [
      { icon: "verified_user", tone: "primary" as const, label: "100% BD Telemetry" },
      { icon: "concierge", tone: "secondary" as const, label: "White-Glove Check" },
      { icon: "support_agent", tone: "container" as const, label: "Gulshan Concierge" },
    ],
  },
} as const;

export type SignInDesignFixture = typeof signInDesignFixture;
