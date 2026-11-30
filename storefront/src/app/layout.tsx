import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { ShellProvider } from "@/providers/ShellProvider";
import { CurrencyProvider } from "@/providers/CurrencyProvider";
import { AuthProvider } from "@/providers/AuthProvider";
import { CommerceProvider } from "@/providers/CommerceProvider";
import { LiveCartProvider } from "@/providers/LiveCartProvider";
import { CartDrawerProvider } from "@/providers/CartDrawerProvider";
import { WishlistProvider } from "@/providers/WishlistProvider";
import { AiConversationProvider } from "@/providers/AiConversationProvider";
import { ToastProvider } from "@/components/ui/Toast";
import { PwaClient } from "@/components/pwa/PwaClient";
import { TrackingProvider } from "@/components/tracking/TrackingProvider";
import "./globals.css";

/**
 * Switzer (ITF / Fontshare FFL) — sole approved Latin design font.
 * Self-hosted from storefront/public/fonts/switzer (official Fontshare package).
 * Variable axis wght 100–900. Italic face included for editorial emphasis.
 */
const switzer = localFont({
  src: [
    {
      path: "../../public/fonts/switzer/Switzer-Variable.woff2",
      weight: "100 900",
      style: "normal",
    },
    {
      path: "../../public/fonts/switzer/Switzer-VariableItalic.woff2",
      weight: "100 900",
      style: "italic",
    },
  ],
  variable: "--font-switzer",
  display: "swap",
  preload: true,
});

export const metadata: Metadata = {
  title: {
    default: "ShopMind AI",
    template: "%s · ShopMind AI",
  },
  description:
    "Premium AI-first single-vendor eCommerce. Less browsing. Better decisions. Faster shopping.",
  applicationName: "ShopMind AI",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "ShopMind",
    statusBarStyle: "default",
  },
  // Served from /public/favicon.ico — avoids App Router favicon metadata-route build invariant.
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#5634D9",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`overflow-x-clip ${switzer.variable}`}>
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
        />
      </head>
      <body className="min-h-screen overflow-x-clip font-sans antialiased">
        <ShellProvider>
          <CurrencyProvider>
            <AuthProvider>
              <CommerceProvider>
                <LiveCartProvider>
                <CartDrawerProvider>
                  <WishlistProvider>
                    <AiConversationProvider>
                      <ToastProvider>
                        <TrackingProvider>
                          {children}
                          <PwaClient />
                        </TrackingProvider>
                      </ToastProvider>
                    </AiConversationProvider>
                  </WishlistProvider>
                </CartDrawerProvider>
                </LiveCartProvider>
              </CommerceProvider>
            </AuthProvider>
          </CurrencyProvider>
        </ShellProvider>
      </body>
    </html>
  );
}
