import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AbandonedCartsPage } from "@/features/growth/AbandonedCartsPage";
import { RolesPage } from "@/features/admin/RbacPages";
import { SystemHealthPage } from "@/features/admin/SystemSettingsPages";
import { SeoPage } from "@/features/cms/SeoPage";

vi.mock("@/context/UiContext", () => ({
  useUi: () => ({ pushToast: vi.fn() }),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    hasPermission: () => true,
    hasAnyPermission: () => true,
  }),
}));

vi.mock("@/services/marketing", () => ({
  listAbandonedCarts: vi.fn(async () => ({
    data: {
      data: [
        {
          id: 101,
          user_id: 7,
          subtotal_amount_minor: 150000,
          marketing_email_consent: "not_recorded",
          recovery_status: "none",
          recovery_attempts: 0,
          updated_at: "2026-11-17T10:00:00Z",
          user: { id: 7, name: "No Consent", email: "noconsent@example.com" },
          items: [{ id: 1, quantity: 1, unit_price_amount_minor: 150000 }],
        },
        {
          id: 102,
          user_id: 8,
          subtotal_amount_minor: 200000,
          marketing_email_consent: "granted",
          recovery_status: "none",
          recovery_attempts: 0,
          updated_at: "2026-11-17T09:00:00Z",
          user: { id: 8, name: "Opted In", email: "opted@example.com" },
          items: [{ id: 2, quantity: 1, unit_price_amount_minor: 200000 }],
        },
      ],
      meta: { current_page: 1, last_page: 1, per_page: 25, total: 2 },
    },
  })),
  markAbandonedCartRecovery: vi.fn(async () => ({ data: {} })),
}));

vi.mock("@/services/governance", () => ({
  fetchRbacRoles: vi.fn(async () => ({
    data: [
      { id: 1, name: "Administrator", slug: "admin", is_system: true, users_count: 1, permissions: [{ id: 1, slug: "settings.manage" }] },
      { id: 2, name: "Catalog Editor", slug: "catalog-editor", is_system: false, users_count: 0, permissions: [] },
    ],
  })),
  fetchPermissionCatalog: vi.fn(async () => ({
    data: {
      database_permissions: [
        { id: 1, slug: "catalog.manage", name: "Manage catalog" },
        { id: 2, slug: "settings.manage", name: "Manage settings" },
      ],
    },
  })),
  createRbacRole: vi.fn(),
  updateRbacRole: vi.fn(),
  deleteRbacRole: vi.fn(),
  fetchSystemHealth: vi.fn(async () => ({
    data: {
      app: "ok",
      database: "ok",
      cache: "ok",
      storage_writable: true,
      queue: "sync",
      pending_jobs: 0,
      failed_jobs: 0,
      mail_mailer: "log",
      mail_configured: false,
      failed_webhook_deliveries: 0,
      timezone: "Asia/Dhaka",
      currency: "BDT",
    },
  })),
}));

vi.mock("@/services/cms", () => ({
  listRedirects: vi.fn(async () => ({
    data: {
      data: [{ id: 1, from_path: "/old-phone", to_path: "/products/flagship", status_code: 301, is_active: true }],
      meta: { current_page: 1, last_page: 1, per_page: 25, total: 1 },
    },
  })),
  fetchSeoAudit: vi.fn(async () => ({
    data: {
      summary: { total_audited: 4, with_warnings: 1, active_redirects: 1 },
      items: [
        {
          entity: "cms_page",
          id: 1,
          name: "Home",
          slug: "/home",
          seo_title: null,
          warnings: ["missing_meta_title"],
        },
      ],
    },
  })),
  createRedirect: vi.fn(),
  updateRedirect: vi.fn(),
  deleteRedirect: vi.fn(),
}));

afterEach(() => {
  cleanup();
});

describe("M7 enterprise admin modules", () => {
  it("enforces consent gating on abandoned cart recovery controls", async () => {
    render(
      <MemoryRouter>
        <AbandonedCartsPage />
      </MemoryRouter>,
    );
    expect(await screen.findByText("noconsent@example.com")).toBeInTheDocument();
    const buttons = await screen.findAllByRole("button", { name: /Queue recovery/i });
    expect(buttons[0]).toBeDisabled();
    expect(buttons[1]).toBeEnabled();
  });

  it("renders RBAC directory with system and custom roles", async () => {
    render(
      <MemoryRouter>
        <RolesPage />
      </MemoryRouter>,
    );
    expect(await screen.findByText("Administrator")).toBeInTheDocument();
    expect(screen.getByText("Catalog Editor")).toBeInTheDocument();
  });

  it("renders operational system health probes accurately", async () => {
    render(
      <MemoryRouter>
        <SystemHealthPage />
      </MemoryRouter>,
    );
    expect(await screen.findByText("Operational system health")).toBeInTheDocument();
    expect(await screen.findByText("Writable")).toBeInTheDocument();
    expect(screen.getByText("BDT · Asia/Dhaka")).toBeInTheDocument();
  });

  it("renders SEO operations audit warnings and redirects", async () => {
    render(
      <MemoryRouter>
        <SeoPage />
      </MemoryRouter>,
    );
    expect(await screen.findByText("SEO operations & redirect manager")).toBeInTheDocument();
    expect(await screen.findByText(/\/old-phone → \/products\/flagship/)).toBeInTheDocument();
    expect(screen.getByText(/missing meta title/i)).toBeInTheDocument();
  });
});
