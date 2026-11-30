import { Suspense, type ReactNode } from "react";
import { defaultAnnouncement, type AnnouncementContent } from "@/config/navigation";
import { AnnouncementBar } from "./AnnouncementBar";
import { LocaleCurrencyControls } from "./LocaleCurrencyControls";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { AILauncher } from "./AILauncher";
import { CompareTray } from "@/features/compare/components";
import { CartChrome } from "@/features/cart/components/CartChrome";
import { SessionExpiredBanner } from "@/components/auth/RequireAuth";
import { resolveFooterGroups, resolvePrimaryNav } from "@/services/navigation";
import { resolvePublishedGlobalSections } from "@/services/cms-page";
import { GlobalFooterCtaSection } from "@/cms/sections/GlobalFooterCtaSection";
import type { CmsGlobalSection } from "@/types/cms";

function HeaderFallback() {
  return (
    <div className="h-14 border-b border-border bg-warm-ivory lg:h-16" aria-hidden />
  );
}

function resolveAnnouncement(globals: CmsGlobalSection[]): AnnouncementContent {
  const found = globals.find((g) => g.type === "announcement_bar");
  if (!found?.content) return defaultAnnouncement;
  const msg = typeof found.content.message === "string" ? found.content.message : "";
  if (!msg) return defaultAnnouncement;
  const cta =
    found.content.cta && typeof found.content.cta === "object"
      ? (found.content.cta as { label?: string; href?: string })
      : null;
  return {
    id: `cms-global-${found.id}`,
    enabled: true,
    message: msg,
    href: typeof cta?.href === "string" ? cta.href : undefined,
    hrefLabel: typeof cta?.label === "string" ? cta.label : undefined,
  };
}

export async function StorefrontShell({
  children,
  showAILauncher = true,
  stickyHeader = true,
}: {
  children: ReactNode;
  showAILauncher?: boolean;
  stickyHeader?: boolean;
}) {
  const [navItems, footerGroups, globals] = await Promise.all([
    resolvePrimaryNav("en"),
    resolveFooterGroups("en"),
    resolvePublishedGlobalSections("en"),
  ]);

  const announcement = resolveAnnouncement(globals);
  const footerCta = globals.find((g) => g.type === "global_footer_cta");

  return (
    <div className="flex min-h-screen flex-col bg-warm-ivory">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-[length:var(--text-label-md)] focus:font-semibold focus:text-charcoal focus:shadow-[var(--shadow-md)]"
      >
        Skip to content
      </a>
      <AnnouncementBar
        content={announcement}
        actions={<LocaleCurrencyControls />}
      />

      <SessionExpiredBanner />
      <Suspense fallback={<HeaderFallback />}>
        <SiteHeader sticky={stickyHeader} navItems={navItems} />
      </Suspense>

      <div id="main-content" className="flex-1" tabIndex={-1}>
        {children}
      </div>

      {footerCta ? (
        <GlobalFooterCtaSection
          section={{
            id: footerCta.id,
            key: footerCta.key,
            type: footerCta.type,
            layout_variant: footerCta.layout_variant,
            content: footerCta.content,
            style: footerCta.style,
          }}
        />
      ) : null}
      <SiteFooter groups={footerGroups} />
      <CompareTray />
      <CartChrome />
      <AILauncher hidden={!showAILauncher} />
    </div>
  );
}
