"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { wishlistDesignFixture as data } from "@/data/fixtures/wishlist-design";

function Ms({
  name,
  className = "",
  filled = false,
}: {
  name: string;
  className?: string;
  filled?: boolean;
}) {
  return (
    <span
      className={`${filled ? "material-symbols-filled" : "material-symbols-outlined"} ${className}`}
     aria-hidden data-ms={name} />
  );
}

type Badge = (typeof data.items)[number]["badges"][number];

function BadgePill({ badge }: { badge: Badge }) {
  if (badge.tone === "drop") {
    return (
      <span className="rounded-full bg-secondary-container px-2.5 py-1 font-label-sm text-label-sm font-semibold tracking-wide text-on-secondary-container">
        {badge.text}
      </span>
    );
  }
  if (badge.tone === "low") {
    return (
      <span className="flex items-center gap-1 rounded-full bg-secondary-fixed px-2.5 py-1 font-label-sm text-label-sm font-semibold tracking-wide text-on-secondary-fixed">
        <span className="h-1.5 w-1.5 rounded-full bg-secondary" /> {badge.text}
      </span>
    );
  }
  if (badge.tone === "low-solid") {
    return (
      <span className="rounded-full bg-secondary-fixed px-2.5 py-1 font-label-sm text-label-sm font-semibold text-on-secondary-fixed">
        {badge.text}
      </span>
    );
  }
  if (badge.tone === "credit") {
    return (
      <span className="rounded-full bg-primary-fixed px-2.5 py-1 font-label-sm text-label-sm font-semibold text-on-primary-fixed">
        {badge.text}
      </span>
    );
  }
  if (badge.tone === "reserved") {
    return (
      <span className="rounded-full bg-surface-container-highest px-2.5 py-1 font-label-sm text-label-sm font-medium text-on-surface-variant">
        {badge.text}
      </span>
    );
  }
  if (badge.tone === "alert") {
    return (
      <span className="flex items-center gap-1 rounded-full bg-primary-container px-2.5 py-1 font-label-sm text-label-sm font-semibold text-on-primary-container">
        <Ms name={"icon" in badge && badge.icon ? badge.icon : "notifications_active"} className="text-[14px]" />
        {badge.text}
      </span>
    );
  }
  return (
    <span className="rounded-full bg-surface/90 px-2.5 py-1 font-label-sm text-label-sm text-on-surface backdrop-blur-md">
      {badge.text}
    </span>
  );
}

export function WishlistDesignView() {
  const [activeCollection, setActiveCollection] = useState("all");
  const [category, setCategory] = useState("all");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [search, setSearch] = useState("");
  const [compareIds, setCompareIds] = useState<string[]>(() =>
    data.items.filter((i) => i.compareDefault).map((i) => i.id),
  );
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [archivedRemoved, setArchivedRemoved] = useState<string[]>([]);

  const items = useMemo(() => {
    return data.items.filter((item) => {
      if (removedIds.includes(item.id)) return false;
      if (category !== "all" && item.category !== category) return false;
      if (inStockOnly && !item.inStock) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (
          !item.title.toLowerCase().includes(q) &&
          !item.brand.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [category, inStockOnly, search, removedIds]);

  const compareItems = useMemo(
    () => data.items.filter((i) => compareIds.includes(i.id) && !removedIds.includes(i.id)),
    [compareIds, removedIds],
  );

  function toggleCompare(id: string) {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) return prev;
      return [...prev, id];
    });
  }

  function createCollection() {
    const name = window.prompt(
      "Enter a title for your curated wardrobe shelf:",
      "e.g. Minimalist Home Audio",
    );
    if (name) {
      window.alert(
        `"${name}" shelf initialized. Add items by clicking the folder icon on any piece.`,
      );
    }
  }

  return (
    <main className="min-h-screen w-full bg-surface">
      <div className="flex w-full flex-col">
        <div className="relative w-full overflow-hidden">
          <div className="pointer-events-none absolute -top-40 right-1/4 h-[500px] w-[500px] rounded-full bg-primary-fixed/30 blur-[120px]" />
          <div className="pointer-events-none absolute top-80 -left-20 h-[420px] w-[420px] rounded-full bg-secondary-fixed/20 blur-[100px]" />

          <div className="relative mx-auto max-w-[1440px] px-margin-sm pt-space-md pb-36 lg:px-margin">
            <nav className="mb-space-md flex items-center gap-2 font-label-sm text-label-sm text-on-surface-variant">
              {data.breadcrumb.map((crumb, i) => (
                <span key={crumb.label} className="contents">
                  {i > 0 ? <span className="text-outline-variant">/</span> : null}
                  {crumb.href ? (
                    <Link href={crumb.href} className="transition-colors hover:text-primary">
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="font-semibold text-on-surface">{crumb.label}</span>
                  )}
                </span>
              ))}
            </nav>

            <header className="mb-space-xl flex flex-col justify-between gap-space-lg lg:flex-row lg:items-end">
              <div className="max-w-2xl space-y-space-xs">
                <div className="inline-flex items-center gap-2 rounded-full bg-primary-fixed/40 px-3 py-1 font-label-sm text-label-sm font-semibold tracking-wider text-primary uppercase">
                  <Ms name="auto_awesome" className="text-[15px]" filled />
                  {data.header.badge}
                </div>
                <h1 className="font-headline-2xl text-headline-2xl tracking-tight text-on-surface">
                  {data.header.title}
                  <span className="text-primary">.</span>
                </h1>
                <p className="max-w-xl font-body-xl text-body-xl leading-relaxed font-normal text-on-surface-variant">
                  {data.header.body}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-space-sm">
                <div className="flex items-center gap-2 rounded-full bg-surface-container-lowest px-space-md py-2.5 shadow-sm">
                  <span className="h-2 w-2 rounded-full bg-primary" />
                  <span className="font-label-lg text-label-lg text-on-surface">
                    <span className="font-bold">{data.header.savedCount}</span> Saved Pieces
                  </span>
                </div>
                <div className="flex items-center gap-2 rounded-full bg-surface-container-lowest px-space-md py-2.5 shadow-sm">
                  <Ms name="folder_special" className="text-[18px] text-on-surface-variant" />
                  <span className="font-label-lg text-label-lg text-on-surface">
                    <span className="font-bold">{data.header.setsCount}</span> Curated Sets
                  </span>
                </div>
                <div className="flex items-center gap-2 rounded-full bg-secondary-fixed/30 px-space-md py-2.5 text-on-secondary-fixed shadow-sm">
                  <Ms name="trending_down" className="text-[18px] text-secondary-container" />
                  <span className="font-label-lg text-label-lg font-semibold">
                    {data.header.dropsLabel}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={createCollection}
                  className="group flex items-center gap-1.5 rounded-full bg-inverse-surface px-space-lg py-2.5 text-inverse-on-surface shadow-md transition-all hover:bg-black"
                >
                  <Ms
                    name="add"
                    className="text-[18px] transition-transform group-hover:rotate-90"
                  />
                  <span className="font-label-lg text-label-lg font-semibold">Create Collection</span>
                </button>
              </div>
            </header>

            {/* Collections */}
            <section className="mb-space-xl">
              <div className="mb-space-sm flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Ms name="shelves" className="text-[20px] text-primary" />
                  <h2 className="font-headline-sm text-headline-sm text-on-surface">
                    Curated Wardrobes & Spatial Shelves
                  </h2>
                </div>
                <span className="font-label-sm text-label-sm tracking-wider text-on-surface-variant uppercase">
                  Filtered View
                </span>
              </div>
              <div className="grid grid-cols-1 gap-space-md sm:grid-cols-2 lg:grid-cols-5">
                {data.collections.map((col) => {
                  const active = activeCollection === col.id;
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => setActiveCollection(col.id)}
                      className={`group relative cursor-pointer rounded-2xl bg-surface-container-lowest p-space-md text-left transition-all ${
                        active
                          ? "shadow-md ring-2 ring-primary"
                          : "shadow-sm hover:-translate-y-0.5 hover:shadow-md"
                      }`}
                    >
                      <div className="mb-space-sm flex items-center justify-between">
                        <span
                          className={`font-label-sm text-label-sm ${
                            active
                              ? "font-bold tracking-wide text-primary uppercase"
                              : "text-on-surface-variant"
                          }`}
                        >
                          {col.eyebrow}
                        </span>
                        <span className="font-label-sm text-label-sm text-on-surface-variant">
                          {col.count}
                        </span>
                      </div>
                      <div className="mb-space-sm grid h-20 grid-cols-3 gap-1.5 overflow-hidden rounded-xl bg-surface-container-low p-1">
                        {col.thumbs.map((src, i) => (
                          <div
                            key={`${col.id}-${i}`}
                            className="relative overflow-hidden rounded-lg bg-surface-container"
                          >
                            <Image
                              src={src}
                              alt=""
                              fill
                              className="object-cover"
                              sizes="80px"
                            />
                          </div>
                        ))}
                      </div>
                      <div className="flex items-center justify-between">
                        <h3
                          className={`font-label-lg text-label-lg text-on-surface transition-colors group-hover:text-primary ${
                            active ? "font-bold" : "font-semibold"
                          }`}
                        >
                          {col.title}
                        </h3>
                        {active ? (
                          <Ms name="check_circle" className="text-[20px] text-primary" />
                        ) : (
                          <Ms
                            name="arrow_forward"
                            className="text-[18px] text-on-surface-variant opacity-0 transition-opacity group-hover:opacity-100"
                          />
                        )}
                      </div>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={createCollection}
                  className="group relative flex cursor-pointer flex-col items-center justify-center rounded-2xl bg-surface-container-low/60 p-space-md text-center transition-all hover:bg-surface-container-lowest hover:shadow-sm"
                >
                  <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-surface-container text-on-surface-variant transition-colors group-hover:bg-primary-fixed group-hover:text-primary">
                    <Ms name="create_new_folder" className="text-[24px]" />
                  </div>
                  <span className="font-label-lg text-label-lg font-semibold text-on-surface">
                    New Wardrobe Shelf
                  </span>
                  <span className="mt-0.5 font-label-sm text-label-sm text-on-surface-variant">
                    Tag & group pieces
                  </span>
                </button>
              </div>
            </section>

            {/* Toolbar */}
            <section className="mb-space-lg flex flex-col items-stretch justify-between gap-space-md rounded-2xl bg-surface-container-lowest p-space-md shadow-sm lg:flex-row lg:items-center">
              <div className="flex flex-1 flex-wrap items-center gap-space-sm">
                <div className="relative min-w-[240px] max-w-xs flex-1">
                  <Ms
                    name="search"
                    className="absolute top-1/2 left-3.5 -translate-y-1/2 text-[18px] text-on-surface-variant"
                  />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search your saved pieces..."
                    className="w-full rounded-full bg-surface-container-low/60 py-2 pr-4 pl-10 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:bg-surface-container-lowest focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  {data.categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      className={`shrink-0 rounded-full px-space-md py-1.5 font-label-md text-label-md transition-colors ${
                        category === cat.id
                          ? "bg-inverse-surface font-medium text-inverse-on-surface"
                          : "bg-surface-container-low text-on-surface-variant hover:text-on-surface"
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-space-md lg:justify-end">
                <label className="flex cursor-pointer items-center gap-2 select-none">
                  <div className="relative">
                    <input
                      type="checkbox"
                      className="peer sr-only"
                      checked={inStockOnly}
                      onChange={(e) => setInStockOnly(e.target.checked)}
                    />
                    <div className="h-5 w-9 rounded-full bg-surface-container-highest transition-colors peer-checked:bg-primary" />
                    <div className="absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white transition-transform peer-checked:translate-x-4" />
                  </div>
                  <span className="font-label-md text-label-md text-on-surface">In-Stock Only</span>
                </label>
                <div className="hidden h-6 w-px bg-surface-container-highest sm:block" />
                <div className="relative flex items-center">
                  <span className="mr-2 font-label-sm text-label-sm text-on-surface-variant">
                    Sort:
                  </span>
                  <select className="cursor-pointer bg-transparent pr-4 font-label-md text-label-md font-semibold text-on-surface focus:outline-none">
                    <option>Recently Saved</option>
                    <option>Price: Low to High</option>
                    <option>Price: High to Low</option>
                    <option>Biggest Price Drop</option>
                  </select>
                </div>
                <button
                  type="button"
                  className="rounded-full bg-surface-container-low px-space-md py-1.5 font-label-md text-label-md font-medium text-on-surface transition-colors hover:bg-surface-container"
                >
                  Select Multiple
                </button>
                <div className="flex items-center rounded-full bg-surface-container-low p-0.5">
                  <button
                    type="button"
                    title="Grid View"
                    onClick={() => setLayout("grid")}
                    className={`rounded-full p-1.5 ${
                      layout === "grid"
                        ? "bg-surface-container-lowest text-primary shadow-sm"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    <Ms name="grid_view" className="text-[18px]" />
                  </button>
                  <button
                    type="button"
                    title="List View"
                    onClick={() => setLayout("list")}
                    className={`rounded-full p-1.5 ${
                      layout === "list"
                        ? "bg-surface-container-lowest text-primary shadow-sm"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    <Ms name="view_agenda" className="text-[18px]" />
                  </button>
                </div>
              </div>
            </section>

            {/* Product grid */}
            <section
              className={`mb-space-xl gap-gutter ${
                layout === "grid"
                  ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
                  : "flex flex-col"
              }`}
            >
              {items.map((item) => {
                const compared = compareIds.includes(item.id);
                const slot =
                  compared && item.compareSlot
                    ? item.compareSlot
                    : compared
                      ? compareIds.indexOf(item.id) + 1
                      : null;
                return (
                  <article
                    key={item.id}
                    className={`group relative flex flex-col justify-between rounded-2xl bg-surface-container-lowest p-space-md shadow-sm transition-all duration-300 hover:shadow-xl ${
                      item.outOfStock ? "opacity-95" : ""
                    } ${layout === "list" ? "sm:flex-row sm:gap-space-md" : ""}`}
                  >
                    <div className={`space-y-space-sm ${layout === "list" ? "sm:flex-1 sm:flex sm:gap-space-md" : ""}`}>
                      <div
                        className={`relative overflow-hidden rounded-xl bg-surface-container-low ${
                          layout === "list" ? "aspect-[4/5] sm:w-48 sm:shrink-0" : "aspect-[4/5]"
                        }`}
                      >
                        <Image
                          src={item.imageUrl}
                          alt={item.imageAlt}
                          fill
                          className={`object-cover transition-transform duration-500 group-hover:scale-105 ${
                            item.outOfStock ? "grayscale-[25%]" : ""
                          }`}
                          sizes="(max-width: 1024px) 50vw, 25vw"
                        />
                        <div className="absolute top-3 left-3 flex flex-col items-start gap-1.5">
                          {item.badges.map((b) => (
                            <BadgePill key={b.text} badge={b} />
                          ))}
                        </div>
                        <button
                          type="button"
                          title="Remove from saved"
                          onClick={() => setRemovedIds((ids) => [...ids, item.id])}
                          className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-surface/90 text-primary shadow-sm backdrop-blur-md transition-transform hover:scale-110"
                        >
                          <Ms name="favorite" className="text-[20px]" filled />
                        </button>
                        <label className="absolute bottom-3 left-3 flex cursor-pointer items-center gap-1.5 rounded-full bg-surface/95 px-3 py-1.5 shadow-sm backdrop-blur-md transition-colors select-none hover:bg-white">
                          <input
                            type="checkbox"
                            checked={compared}
                            onChange={() => toggleCompare(item.id)}
                            className="accent-primary h-4 w-4 cursor-pointer rounded text-primary focus:ring-0"
                          />
                          <span
                            className={`font-label-sm text-label-sm ${
                              compared ? "font-semibold text-primary" : "text-on-surface"
                            }`}
                          >
                            {compared && slot ? `In Compare (Slot ${slot})` : "Compare"}
                          </span>
                        </label>
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between font-label-sm text-label-sm text-on-surface-variant">
                          <span>{item.brand}</span>
                          <span
                            className={
                              item.statusTone === "in-stock"
                                ? "flex items-center gap-1 text-primary"
                                : item.statusTone === "error"
                                  ? "font-medium text-error"
                                  : item.statusTone === "dispatch" ||
                                      item.statusTone === "in-stock-plain"
                                    ? "font-medium text-primary"
                                    : ""
                            }
                          >
                            {item.statusTone === "in-stock" ? (
                              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                            ) : null}
                            {item.status}
                          </span>
                        </div>
                        <h3 className="line-clamp-2 font-label-lg text-label-lg leading-snug font-bold text-on-surface transition-colors group-hover:text-primary">
                          {item.title}
                        </h3>
                      </div>
                    </div>
                    <div className={`space-y-space-sm pt-space-md ${layout === "list" ? "sm:w-56 sm:shrink-0 sm:pt-0 sm:self-end" : ""}`}>
                      <div className="flex items-baseline gap-2">
                        <span className="font-price-display text-price-display text-on-surface">
                          {item.price}
                        </span>
                        {item.comparePrice ? (
                          <span className="font-body-md text-body-md text-outline line-through">
                            {item.comparePrice}
                          </span>
                        ) : null}
                        {item.note ? (
                          <span className="font-label-sm text-label-sm text-outline">
                            {item.note}
                          </span>
                        ) : null}
                      </div>
                      {item.outOfStock ? (
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <button
                            type="button"
                            className="flex cursor-default items-center justify-center gap-1 rounded-full bg-surface-container-high px-space-sm py-2.5 font-label-md text-label-md font-semibold text-on-surface-variant"
                          >
                            <Ms name="check" className="text-[16px]" />
                            Alert Active
                          </button>
                          <Link
                            href="/shop"
                            className="flex items-center justify-center gap-1 rounded-full bg-primary-fixed px-space-sm py-2.5 font-label-md text-label-md font-semibold text-primary transition-colors hover:bg-primary-container hover:text-on-primary-container"
                          >
                            <Ms name="search_spark" className="text-[16px]" />
                            Find Similar
                          </Link>
                        </div>
                      ) : (
                        <div className="grid grid-cols-5 gap-2 pt-1">
                          <button
                            type="button"
                            className="col-span-4 flex items-center justify-center gap-2 rounded-full bg-inverse-surface px-space-md py-2.5 font-label-md text-label-md font-semibold text-inverse-on-surface transition-colors hover:bg-black"
                          >
                            <Ms name="shopping_bag" className="text-[18px]" />
                            Add to Bag
                          </button>
                          <button
                            type="button"
                            title="Move to Collection"
                            className="col-span-1 flex items-center justify-center rounded-full bg-surface-container-low text-on-surface transition-colors hover:bg-surface-container"
                          >
                            <Ms name="drive_file_move" className="text-[18px]" />
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </section>

            {/* Saved for another day */}
            <section className="mb-space-xl rounded-3xl bg-surface-container p-space-lg lg:p-space-xl">
              <div className="mb-space-lg flex flex-col items-start justify-between gap-space-sm md:flex-row md:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <Ms name="archive" className="text-[22px] text-on-surface-variant" />
                    <h2 className="font-headline-md text-headline-md text-on-surface">
                      Saved for Another Day
                    </h2>
                  </div>
                  <p className="mt-1 font-body-md text-body-md text-on-surface-variant">
                    Items previously placed in your shopping bag and softly moved aside to
                    deliberate later.
                  </p>
                </div>
                <span className="font-label-sm text-label-sm tracking-wider text-on-surface-variant uppercase">
                  {data.archived.filter((a) => !archivedRemoved.includes(a.id)).length} Items
                  Stored
                </span>
              </div>
              <div className="grid grid-cols-1 gap-space-md md:grid-cols-2">
                {data.archived
                  .filter((a) => !archivedRemoved.includes(a.id))
                  .map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-space-md rounded-2xl bg-surface-container-lowest p-space-md shadow-sm transition-shadow hover:shadow-md"
                    >
                      <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-surface-container-low">
                        <Image
                          src={item.imageUrl}
                          alt={item.imageAlt}
                          fill
                          className="object-cover"
                          sizes="96px"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-label-sm text-label-sm text-on-surface-variant">
                          {item.brand}
                        </div>
                        <h4 className="truncate font-label-lg text-label-lg font-semibold text-on-surface">
                          {item.title}
                        </h4>
                        <div className="mt-1 font-price-display text-price-display text-on-surface">
                          {item.price}
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-2">
                        <button
                          type="button"
                          className="flex items-center gap-1.5 rounded-full bg-primary px-space-md py-2 font-label-md text-label-md font-semibold text-on-primary shadow-sm transition-colors hover:bg-primary-container"
                        >
                          <Ms name="shopping_bag" className="text-[16px]" />
                          Move to Bag
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setArchivedRemoved((ids) => [...ids, item.id])
                          }
                          className="flex items-center gap-1 font-label-sm text-label-sm text-on-surface-variant transition-colors hover:text-error"
                        >
                          <Ms name="close" className="text-[14px]" /> Remove
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </section>

            {/* Trust */}
            <section className="grid grid-cols-1 gap-space-md pt-space-md pb-space-lg md:grid-cols-2 lg:grid-cols-4">
              {data.trust.map((item) => (
                <div
                  key={item.title}
                  className="flex items-start gap-space-md rounded-2xl bg-surface-container-low/70 p-space-md"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-container-lowest text-primary shadow-sm">
                    <Ms name={item.icon} className="text-[20px]" />
                  </div>
                  <div>
                    <h4 className="font-label-lg text-label-lg font-semibold text-on-surface">
                      {item.title}
                    </h4>
                    <p className="mt-0.5 font-body-md text-body-md text-on-surface-variant">
                      {item.body}
                    </p>
                  </div>
                </div>
              ))}
            </section>
          </div>
        </div>

        {/* Floating compare tray */}
        <aside className="fixed bottom-6 left-1/2 z-40 w-[95%] max-w-4xl -translate-x-1/2 rounded-2xl bg-inverse-surface/95 p-space-md text-inverse-on-surface shadow-2xl backdrop-blur-xl transition-all">
          <div className="flex flex-col items-center justify-between gap-space-md md:flex-row">
            <div className="flex w-full items-center gap-space-md md:w-auto">
              <div>
                <div className="flex items-center gap-1.5 font-label-sm text-label-sm font-bold tracking-wider text-primary-fixed-dim uppercase">
                  <Ms name="compare_arrows" className="text-[16px]" />
                  Compare Studio
                </div>
                <div className="font-body-md text-body-md text-surface-container-highest">
                  {compareItems.length} of 4 selected
                </div>
              </div>
              <div className="hidden h-8 w-px bg-tertiary-container sm:block" />
              <div className="flex items-center gap-2">
                {compareItems.slice(0, 4).map((item) => (
                  <div
                    key={item.id}
                    className="group relative h-12 w-12 overflow-hidden rounded-xl bg-surface-container-low shadow-sm"
                  >
                    <Image
                      src={
                        item.id === "sony"
                          ? data.tray.sonyThumb
                          : item.id === "bo-explore"
                            ? data.tray.boThumb
                            : item.imageUrl
                      }
                      alt=""
                      fill
                      className="object-cover"
                      sizes="48px"
                    />
                    <button
                      type="button"
                      title="Remove item"
                      onClick={() => toggleCompare(item.id)}
                      className="absolute inset-0 flex items-center justify-center bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100"
                    >
                      <Ms name="close" className="text-[16px]" />
                    </button>
                  </div>
                ))}
                {compareItems.length < 4 ? (
                  <div
                    className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-xl bg-surface-container-highest/20 text-surface-variant transition-colors hover:text-surface-bright"
                    title="Select another item from grid"
                  >
                    <Ms name="add" className="text-[18px]" />
                  </div>
                ) : null}
              </div>
            </div>
            <div className="flex w-full items-center justify-end gap-space-md md:w-auto">
              <button
                type="button"
                onClick={() => setCompareIds([])}
                className="font-label-md text-label-md text-tertiary-fixed-dim transition-colors hover:text-white"
              >
                Clear All
              </button>
              <Link
                href="/compare"
                className="group flex items-center gap-2 rounded-full bg-primary-container px-space-lg py-2.5 font-label-lg text-label-lg font-semibold text-on-primary shadow-lg transition-all hover:bg-primary"
              >
                <span>Launch AI Comparison Studio</span>
                <Ms
                  name="arrow_forward"
                  className="text-[18px] transition-transform group-hover:translate-x-1"
                />
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
