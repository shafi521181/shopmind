import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { PageDirectoryPage } from "@/features/cms/PageDirectoryPage";

vi.mock("@/context/UiContext", () => ({
  useUi: () => ({ pushToast: vi.fn() }),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    hasPermission: (perm: string) =>
      ["cms.view", "cms.manage", "cms.publish"].includes(perm),
  }),
}));

vi.mock("@/services/cms", () => ({
  listPages: vi.fn(async () => ({
    data: {
      data: [
        {
          id: 4,
          title: "Homepage",
          slug: "home",
          locale: "en",
          status: "draft",
          workflow_status: "draft",
          template: "home",
          sections_count: 16,
        },
      ],
      current_page: 1,
      last_page: 1,
      per_page: 25,
      total: 1,
    },
  })),
  createPage: vi.fn(),
  duplicatePage: vi.fn(),
  archivePage: vi.fn(),
  restorePage: vi.fn(),
  submitPage: vi.fn(),
  approvePage: vi.fn(),
  publishPage: vi.fn(),
  issuePreviewToken: vi.fn(),
}));

describe("PageDirectoryPage", () => {
  it("renders CMS pages with Visual Builder primary action", async () => {
    render(
      <MemoryRouter>
        <PageDirectoryPage />
      </MemoryRouter>,
    );
    expect(await screen.findByRole("link", { name: "Homepage" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Visual edit" })).toHaveAttribute(
      "href",
      "/content/cms/visual/4",
    );
  });
});
