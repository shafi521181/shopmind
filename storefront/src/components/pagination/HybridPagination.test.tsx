import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useHybridPagination } from "@/hooks/useHybridPagination";
import type { PageResult } from "@/lib/pagination-utils";
import { HybridPagination, paginationCopy } from "./HybridPagination";

vi.mock("next/navigation", () => ({
  usePathname: () => window.location.pathname,
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

type Item = { id: string };
const PAGE_SIZE = 12;

function dataset(total: number): Item[] {
  return Array.from({ length: total }, (_, i) => ({ id: `p${i + 1}` }));
}

function pageOf(all: Item[], page: number): PageResult<Item> {
  const totalPages = Math.ceil(all.length / PAGE_SIZE);
  return {
    items: all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    page,
    pageSize: PAGE_SIZE,
    total: all.length,
    totalPages,
  };
}

function serverFetch(all: Item[]) {
  return vi.fn(async (page: number) => pageOf(all, page));
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function Harness({
  initial,
  fetchPage,
}: {
  initial: PageResult<Item>;
  fetchPage: (page: number, signal: AbortSignal) => Promise<PageResult<Item>>;
}) {
  const pagination = useHybridPagination({ initial, fetchPage, getId: (x: Item) => x.id });
  return (
    <div>
      <ul data-testid="items">
        {pagination.items.map((item) => (
          <li key={item.id}>{item.id}</li>
        ))}
      </ul>
      <HybridPagination pagination={pagination} copy={paginationCopy.products} />
    </div>
  );
}

function renderedIds(): string[] {
  return within(screen.getByTestId("items"))
    .queryAllByRole("listitem")
    .map((li) => li.textContent ?? "");
}

beforeEach(() => {
  window.history.replaceState(null, "", "/shop");
});
afterEach(() => cleanup());

describe("HybridPagination visibility", () => {
  it.each([0, 8, 12])("is hidden entirely when total is %i", (total) => {
    const all = dataset(total);
    render(<Harness initial={pageOf(all, 1)} fetchPage={serverFetch(all)} />);
    expect(screen.queryByRole("navigation")).toBeNull();
    expect(screen.queryByRole("progressbar")).toBeNull();
    expect(screen.queryByRole("button", { name: /load next/i })).toBeNull();
  });

  it("shows count, progress, pages and the remaining count at 13", () => {
    const all = dataset(13);
    render(<Harness initial={pageOf(all, 1)} fetchPage={serverFetch(all)} />);
    expect(screen.getByText(/of 13 curated pieces/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Page 2" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Load Next 1 Piece" })).toBeTruthy();
  });

  it("renders 1 2 3 … 11 for 128 items with the first page current", () => {
    const all = dataset(128);
    render(<Harness initial={pageOf(all, 1)} fetchPage={serverFetch(all)} />);
    const nav = screen.getByRole("navigation", { name: "Product pages" });
    const pages = within(nav)
      .getAllByRole("link", { name: /^Page \d+$/ })
      .map((a) => a.textContent);
    expect(pages).toEqual(["1", "2", "3", "11"]);
    expect(screen.getByRole("link", { name: "Page 1" }).getAttribute("aria-current")).toBe("page");
    expect(screen.queryByRole("link", { name: "Previous page" })).toBeNull();
    expect(screen.getByRole("link", { name: "Next page" }).getAttribute("href")).toBe("/shop?page=2");
    expect(screen.getByText("Showing", { exact: false }).textContent).toContain("12");
    expect(screen.getByTestId("pagination-progress-fill").style.width).toBe("9.375%");
  });

  it("keeps filters and sort in page links", () => {
    window.history.replaceState(null, "", "/shop?brand=a&sort=price_asc");
    const all = dataset(30);
    render(<Harness initial={pageOf(all, 1)} fetchPage={serverFetch(all)} />);
    expect(screen.getByRole("link", { name: "Page 3" }).getAttribute("href")).toBe(
      "/shop?brand=a&sort=price_asc&page=3",
    );
  });
});

describe("numbered navigation", () => {
  it("replaces items, pushes ?page=N and moves aria-current", async () => {
    const all = dataset(128);
    const fetchPage = serverFetch(all);
    render(<Harness initial={pageOf(all, 1)} fetchPage={fetchPage} />);

    fireEvent.click(screen.getByRole("link", { name: "Page 2" }));

    await waitFor(() => expect(renderedIds()[0]).toBe("p13"));
    expect(renderedIds()).toHaveLength(12);
    expect(fetchPage).toHaveBeenCalledWith(2, expect.any(AbortSignal));
    expect(window.location.search).toBe("?page=2");
    expect(screen.getByRole("link", { name: "Page 2" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "Previous page" }).getAttribute("href")).toBe("/shop");
  });

  it("restores the page from the URL on Back/Forward", async () => {
    const all = dataset(40);
    const fetchPage = serverFetch(all);
    const initial = pageOf(all, 1);
    const { rerender } = render(<Harness initial={initial} fetchPage={fetchPage} />);

    fireEvent.click(screen.getByRole("link", { name: "Page 3" }));
    await waitFor(() => expect(renderedIds()[0]).toBe("p25"));

    act(() => window.history.replaceState(null, "", "/shop"));
    rerender(<Harness initial={initial} fetchPage={fetchPage} />);

    await waitFor(() => expect(renderedIds()[0]).toBe("p1"));
    expect(fetchPage).toHaveBeenLastCalledWith(1, expect.any(AbortSignal));
  });

  it("cancels the previous request when another page is chosen", async () => {
    const all = dataset(60);
    const first = deferred<PageResult<Item>>();
    const signals: AbortSignal[] = [];
    const fetchPage = vi.fn((page: number, signal: AbortSignal) => {
      signals.push(signal);
      return page === 2 ? first.promise : Promise.resolve(pageOf(all, page));
    });
    render(<Harness initial={pageOf(all, 1)} fetchPage={fetchPage} />);

    fireEvent.click(screen.getByRole("link", { name: "Page 2" }));
    fireEvent.click(screen.getByRole("link", { name: "Page 3" }));
    await waitFor(() => expect(renderedIds()[0]).toBe("p25"));

    expect(signals[0]?.aborted).toBe(true);
    await act(async () => first.resolve(pageOf(all, 2)));
    expect(renderedIds()[0]).toBe("p25");
  });
});

describe("Load More", () => {
  it("appends the next page without changing the URL", async () => {
    const all = dataset(128);
    render(<Harness initial={pageOf(all, 1)} fetchPage={serverFetch(all)} />);

    fireEvent.click(screen.getByRole("button", { name: "Load Next 12 Pieces" }));

    await waitFor(() => expect(renderedIds()).toHaveLength(24));
    expect(renderedIds()[12]).toBe("p13");
    expect(window.location.search).toBe("");
    expect(screen.getByTestId("pagination-progress-fill").style.width).toBe("18.75%");
    expect(screen.getByRole("link", { name: "Page 2" }).getAttribute("aria-current")).toBe("page");
  });

  it("loads the final partial page and then hides", async () => {
    const all = dataset(25);
    render(<Harness initial={pageOf(all, 1)} fetchPage={serverFetch(all)} />);

    fireEvent.click(screen.getByRole("button", { name: "Load Next 12 Pieces" }));
    await waitFor(() => expect(renderedIds()).toHaveLength(24));
    fireEvent.click(screen.getByRole("button", { name: "Load Next 1 Piece" }));
    await waitFor(() => expect(renderedIds()).toHaveLength(25));

    expect(screen.queryByRole("button", { name: /load next/i })).toBeNull();
    expect(screen.getByTestId("pagination-progress-fill").style.width).toBe("100%");
  });

  it("never renders duplicate ids when pages overlap", async () => {
    const all = dataset(30);
    const fetchPage = vi.fn(async () => ({
      ...pageOf(all, 2),
      items: [all[11]!, ...pageOf(all, 2).items],
    }));
    render(<Harness initial={pageOf(all, 1)} fetchPage={fetchPage} />);

    fireEvent.click(screen.getByRole("button", { name: /load next/i }));
    await waitFor(() => expect(renderedIds()).toHaveLength(24));
    expect(new Set(renderedIds()).size).toBe(24);
  });

  it("drops a pending append when filters change (new server page)", async () => {
    const all = dataset(40);
    const pending = deferred<PageResult<Item>>();
    const fetchPage = vi.fn(() => pending.promise);
    const { rerender } = render(<Harness initial={pageOf(all, 1)} fetchPage={fetchPage} />);

    fireEvent.click(screen.getByRole("button", { name: /load next/i }));
    const filtered = dataset(14).map((x) => ({ id: `f-${x.id}` }));
    rerender(<Harness initial={pageOf(filtered, 1)} fetchPage={serverFetch(filtered)} />);
    await act(async () => pending.resolve(pageOf(all, 2)));

    expect(renderedIds()).toHaveLength(12);
    expect(renderedIds().every((id) => id.startsWith("f-"))).toBe(true);
    expect(screen.getByText(/of 14 curated pieces/)).toBeTruthy();
  });

  it("shows an error with retry, then recovers", async () => {
    const all = dataset(30);
    const fetchPage = vi
      .fn()
      .mockRejectedValueOnce(new Error("Network down"))
      .mockImplementation(async (page: number) => pageOf(all, page));
    render(<Harness initial={pageOf(all, 1)} fetchPage={fetchPage} />);

    fireEvent.click(screen.getByRole("button", { name: /load next/i }));
    expect((await screen.findByRole("alert")).textContent).toContain("Network down");

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(renderedIds()).toHaveLength(24));
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
