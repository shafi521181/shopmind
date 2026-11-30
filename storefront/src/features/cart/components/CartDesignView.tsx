"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { formatMoney } from "@/lib/format-money";
import {
  cartDesignFixture as data,
  type CartDesignLine,
} from "@/data/fixtures/cart-design";

function Ms({ name, className = "" }: { name: string; className?: string }) {
  return (
    <span className={`material-symbols-outlined ${className}`} aria-hidden data-ms={name} />
  );
}

function badgeClass(tone: CartDesignLine["badgeTone"]) {
  return tone === "sale"
    ? "bg-secondary-container text-on-secondary-container"
    : "bg-surface-container-lowest/90 backdrop-blur-sm text-on-surface";
}

export function CartDesignView() {
  const [qtys, setQtys] = useState<Record<string, number>>(() =>
    Object.fromEntries(data.lines.map((l) => [l.id, l.qty])),
  );
  const [district, setDistrict] = useState(data.delivery.districts[0] ?? "Dhaka");
  const [thana, setThana] = useState(data.delivery.thanas[0] ?? "");
  const [postal, setPostal] = useState(data.delivery.postalDefault);
  const [promoInput, setPromoInput] = useState("");
  const [promoApplied, setPromoApplied] = useState(true);

  function adjustQty(id: string, delta: number) {
    setQtys((prev) => {
      const next = Math.min(5, Math.max(1, (prev[id] ?? 1) + delta));
      return { ...prev, [id]: next };
    });
  }

  return (
    <main className="min-h-screen w-full bg-surface">
      <div className="flex w-full flex-col">
        <div className="relative mx-auto w-full max-w-[1360px] px-margin-sm py-space-md lg:px-space-xl">
          {/* Header utility */}
          <div className="mb-space-lg flex flex-col justify-between gap-space-sm md:flex-row md:items-end">
            <div className="space-y-1">
              <nav className="flex items-center gap-2 font-label-md text-label-md text-on-surface-variant">
                <Link href="/" className="transition-colors hover:text-on-surface">
                  Home
                </Link>
                <span className="text-outline/40">/</span>
                <span className="font-semibold text-on-surface">Shopping Bag</span>
              </nav>
              <div className="flex items-baseline gap-space-md">
                <h1 className="font-headline-xl text-headline-xl tracking-tight text-on-surface">
                  {data.title}
                </h1>
                <span className="rounded-full bg-surface-container px-space-md py-0.5 font-label-md text-label-md font-medium text-on-surface-variant">
                  {data.itemCountLabel}
                </span>
              </div>
            </div>
            <Link
              href={data.continueHref}
              className="group flex items-center gap-1.5 font-label-lg text-label-lg text-primary transition-all hover:text-primary-container"
            >
              <span>{data.continueLabel}</span>
              <Ms
                name="arrow_forward"
                className="text-[18px] transition-transform group-hover:translate-x-1"
              />
            </Link>
          </div>

          <div className="grid grid-cols-1 items-start gap-space-lg lg:grid-cols-12 lg:gap-space-xl">
            {/* LEFT */}
            <div className="space-y-space-xl lg:col-span-8">
              {/* Lines */}
              <div className="space-y-space-lg rounded-xl bg-surface-container-lowest p-space-md shadow-sm sm:p-space-lg">
                <div className="hidden grid-cols-12 gap-space-md pb-space-sm font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant sm:grid">
                  <div className="col-span-6">Curated Item</div>
                  <div className="col-span-3 text-center">Quantity</div>
                  <div className="col-span-3 text-right">Subtotal</div>
                </div>

                {data.lines.map((line, index) => {
                  const qty = qtys[line.id] ?? line.qty;
                  const lineTotal = line.unitPrice * qty;
                  return (
                    <div key={line.id}>
                      {index > 0 ? (
                        <div className="my-space-md h-px w-full bg-surface-container-high" />
                      ) : null}
                      <div
                        className={`flex flex-col items-start gap-space-md bg-surface-container-lowest transition-colors sm:grid sm:grid-cols-12 ${
                          index === 0 ? "pt-space-md" : ""
                        }`}
                      >
                        <div className="flex w-full gap-space-md sm:col-span-6">
                          <div className="relative h-28 w-24 shrink-0 overflow-hidden rounded-lg bg-surface-container sm:h-32 sm:w-28">
                            <Image
                              src={line.imageUrl}
                              alt={line.imageAlt}
                              fill
                              className="object-cover"
                              sizes="112px"
                            />
                            <span
                              className={`absolute top-1.5 left-1.5 rounded px-1.5 py-0.5 font-label-sm text-[10px] font-semibold tracking-wide ${badgeClass(line.badgeTone)}`}
                            >
                              {line.badge}
                            </span>
                          </div>
                          <div className="min-w-0 flex-1 space-y-1">
                            <p className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
                              {line.brand}
                            </p>
                            <h2 className="line-clamp-2 font-label-lg text-label-lg leading-snug font-semibold text-on-surface">
                              {line.title}
                            </h2>
                            <div className="space-y-0.5 pt-0.5">
                              {line.meta.map((row) => (
                                <p
                                  key={row.label}
                                  className="font-label-md text-label-md text-on-surface-variant"
                                >
                                  {row.label}:{" "}
                                  <span className="font-medium text-on-surface">{row.value}</span>
                                </p>
                              ))}
                            </div>
                            <div className="flex items-center gap-1.5 pt-1 font-label-sm text-label-sm text-primary">
                              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary-container" />
                              <span>{line.stockLabel}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex w-full items-center justify-between gap-space-xs pt-2 sm:col-span-3 sm:flex-col sm:justify-center sm:pt-0">
                          <div className="flex items-center rounded-full bg-surface-container px-2 py-1 shadow-inner">
                            <button
                              type="button"
                              aria-label="Decrease quantity"
                              onClick={() => adjustQty(line.id, -1)}
                              className="flex h-7 w-7 items-center justify-center rounded-full text-on-surface transition-colors hover:bg-surface-container-lowest"
                            >
                              <Ms name="remove" className="text-[16px]" />
                            </button>
                            <span className="w-8 text-center font-label-md text-label-md font-semibold text-on-surface">
                              {qty}
                            </span>
                            <button
                              type="button"
                              aria-label="Increase quantity"
                              onClick={() => adjustQty(line.id, 1)}
                              className="flex h-7 w-7 items-center justify-center rounded-full text-on-surface transition-colors hover:bg-surface-container-lowest"
                            >
                              <Ms name="add" className="text-[16px]" />
                            </button>
                          </div>
                          <div className="flex items-baseline gap-2 sm:hidden">
                            <span className="font-price-display text-price-display text-on-surface">
                              {formatMoney({ amount: lineTotal })}
                            </span>
                            {line.compareAtLine ? (
                              <span className="font-label-sm text-label-sm text-on-surface-variant line-through">
                                {formatMoney({ amount: line.compareAtLine })}
                              </span>
                            ) : null}
                          </div>
                        </div>

                        <div className="flex h-full w-full flex-col justify-between pt-1 sm:col-span-3 sm:items-end sm:pt-0 sm:text-right">
                          <div className="hidden sm:block">
                            {line.compareAtLine ? (
                              <div className="flex items-baseline justify-end gap-1.5">
                                <span className="font-price-display text-price-display text-on-surface">
                                  {formatMoney({ amount: lineTotal })}
                                </span>
                                <span className="font-label-sm text-label-sm text-on-surface-variant line-through">
                                  {formatMoney({ amount: line.compareAtLine })}
                                </span>
                              </div>
                            ) : (
                              <span className="font-price-display text-price-display text-on-surface">
                                {formatMoney({ amount: lineTotal })}
                              </span>
                            )}
                            {line.eachNote ? (
                              <p
                                className={`font-label-sm text-label-sm ${
                                  line.eachNoteTone === "secondary"
                                    ? "font-medium text-secondary"
                                    : "text-on-surface-variant"
                                }`}
                              >
                                {line.eachNote}
                              </p>
                            ) : null}
                          </div>
                          <div className="flex items-center gap-3 pt-2 font-label-md text-label-md text-on-surface-variant">
                            <button
                              type="button"
                              className="flex items-center gap-0.5 transition-colors hover:text-primary"
                            >
                              <Ms name="tune" className="text-[14px]" />
                              <span className="hidden xl:inline">Edit</span>
                            </button>
                            <button
                              type="button"
                              className="flex items-center gap-0.5 transition-colors hover:text-on-surface"
                            >
                              <Ms name="bookmark" className="text-[14px]" />
                              <span className="hidden xl:inline">Save</span>
                            </button>
                            <button
                              type="button"
                              className="flex items-center gap-0.5 transition-colors hover:text-error"
                            >
                              <Ms name="delete" className="text-[14px]" />
                              <span className="hidden xl:inline">Remove</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Delivery */}
              <div className="space-y-space-md rounded-xl bg-surface-container-lowest p-space-md shadow-sm sm:p-space-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-space-sm">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-fixed text-primary">
                      <Ms name="local_shipping" className="text-[18px]" />
                    </div>
                    <div>
                      <h3 className="font-label-lg text-label-lg font-semibold text-on-surface">
                        {data.delivery.title}
                      </h3>
                      <p className="font-body-md text-body-md text-on-surface-variant">
                        {data.delivery.subtitle}
                      </p>
                    </div>
                  </div>
                  <span className="flex items-center gap-1 rounded-full bg-surface-container px-space-md py-1 font-label-sm text-label-sm font-semibold text-primary">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary-container" />
                    {data.delivery.hubsBadge}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-space-sm pt-space-xs sm:grid-cols-4">
                  <div className="space-y-1">
                    <label
                      htmlFor="cart-delivery-district"
                      className="font-label-sm text-label-sm font-medium text-on-surface-variant"
                    >
                      District
                    </label>
                    <div className="relative">
                      <select
                        id="cart-delivery-district"
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                        className="w-full cursor-pointer appearance-none rounded-lg bg-surface-container px-space-md py-2 font-body-md text-body-md text-on-surface focus:bg-surface-container-low focus:outline-none"
                      >
                        {data.delivery.districts.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                      <Ms
                        name="expand_more"
                        className="pointer-events-none absolute top-2.5 right-2.5 text-[18px] text-on-surface-variant"
                      />
                    </div>
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <label
                      htmlFor="cart-delivery-thana"
                      className="font-label-sm text-label-sm font-medium text-on-surface-variant"
                    >
                      Thana / Neighborhood
                    </label>
                    <div className="relative">
                      <select
                        id="cart-delivery-thana"
                        value={thana}
                        onChange={(e) => setThana(e.target.value)}
                        className="w-full cursor-pointer appearance-none rounded-lg bg-surface-container px-space-md py-2 font-body-md text-body-md text-on-surface focus:bg-surface-container-low focus:outline-none"
                      >
                        {data.delivery.thanas.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                      <Ms
                        name="expand_more"
                        className="pointer-events-none absolute top-2.5 right-2.5 text-[18px] text-on-surface-variant"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="cart-delivery-postal"
                      className="font-label-sm text-label-sm font-medium text-on-surface-variant"
                    >
                      Postal Code
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        id="cart-delivery-postal"
                        type="text"
                        value={postal}
                        onChange={(e) => setPostal(e.target.value)}
                        className="w-full rounded-lg bg-surface-container px-space-md py-2 font-body-md text-body-md text-on-surface focus:bg-surface-container-low focus:outline-none"
                      />
                      <button
                        type="button"
                        className="shrink-0 rounded-lg bg-inverse-surface px-space-md py-2 font-label-md text-label-md font-semibold text-inverse-on-surface transition-colors hover:bg-tertiary"
                      >
                        Update
                      </button>
                    </div>
                  </div>
                </div>
                <div className="flex flex-col items-start justify-between gap-space-sm rounded-lg bg-surface-container-low p-space-md sm:flex-row sm:items-center">
                  <div className="flex items-start gap-space-sm">
                    <Ms name="verified" className="mt-0.5 shrink-0 text-[20px] text-primary" />
                    <div>
                      <p className="font-label-lg text-label-lg font-medium text-on-surface">
                        {data.delivery.estimateTitle}
                      </p>
                      <p className="font-body-md text-body-md text-on-surface-variant">
                        {data.delivery.estimateBodyPrefix}{" "}
                        <span className="font-semibold text-secondary">
                          {data.delivery.estimateStrong}
                        </span>{" "}
                        {data.delivery.estimateBodySuffix}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="font-label-md text-label-md text-on-surface-variant line-through">
                      {data.delivery.shippingStruck}
                    </span>
                    <span className="ml-1.5 font-label-lg text-label-lg font-bold text-primary">
                      {data.delivery.shippingFree}
                    </span>
                  </div>
                </div>
              </div>

              {/* Promo */}
              <div className="space-y-space-md rounded-xl bg-surface-container-lowest p-space-md shadow-sm sm:p-space-lg">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-2 font-label-lg text-label-lg font-semibold text-on-surface">
                    <Ms name="confirmation_number" className="text-[18px] text-on-surface-variant" />
                    {data.promo.title}
                  </h3>
                  <button type="button" className="font-label-md text-label-md text-primary hover:underline">
                    {data.promo.offersCta}
                  </button>
                </div>
                <div className="flex flex-col items-stretch gap-space-sm sm:flex-row">
                  <div className="relative flex-1">
                    <input
                      id="cart-promo-code"
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      placeholder={data.promo.placeholder}
                      aria-label="Promo code"
                      className="w-full rounded-lg bg-surface-container px-space-md py-2.5 font-body-md text-body-md tracking-wider text-on-surface uppercase placeholder:text-on-surface-variant/60 focus:bg-surface-container-low focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setPromoApplied(true)}
                    className="rounded-lg bg-surface-container px-space-xl py-2.5 font-label-lg text-label-lg font-semibold text-on-surface transition-all hover:bg-inverse-surface hover:text-inverse-on-surface"
                  >
                    {data.promo.applyLabel}
                  </button>
                </div>
                {promoApplied ? (
                  <div className="flex items-center justify-between rounded-lg bg-primary-fixed/40 px-space-md py-2 text-on-primary-fixed">
                    <div className="flex items-center gap-space-sm">
                      <Ms name="check_circle" className="text-[18px] text-primary" />
                      <span className="font-label-md text-label-md font-semibold">
                        {data.promo.appliedCode}
                      </span>
                      <span className="font-body-md text-body-md text-on-surface-variant">
                        {data.promo.appliedNote}
                      </span>
                    </div>
                    <div className="flex items-center gap-space-md">
                      <span className="font-label-lg text-label-lg font-bold text-primary">
                        {data.promo.appliedSavings}
                      </span>
                      <button
                        type="button"
                        title="Remove promotion"
                        onClick={() => setPromoApplied(false)}
                        className="flex h-6 w-6 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-primary-fixed"
                      >
                        <Ms name="close" className="text-[16px]" />
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>

              {/* AI Smart Cart */}
              <div className="relative space-y-space-md overflow-hidden rounded-xl bg-gradient-to-br from-primary-fixed/30 via-surface-container-lowest to-surface-container-lowest p-space-md shadow-sm sm:p-space-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-container px-space-md py-1 font-label-sm text-label-sm font-semibold tracking-wide text-on-primary-container">
                      <Ms name="auto_awesome" className="text-[14px]" />
                      {data.ai.badge}
                    </span>
                    <span className="hidden font-label-sm text-label-sm text-on-surface-variant sm:inline">
                      {data.ai.context}
                    </span>
                  </div>
                  <span className="font-label-sm text-label-sm font-medium text-primary">
                    {data.ai.confidence}
                  </span>
                </div>
                <div className="space-y-1">
                  <h3 className="font-headline-sm text-headline-sm tracking-tight font-semibold text-on-surface">
                    {data.ai.title}
                  </h3>
                  <p className="font-body-md text-body-md leading-relaxed text-on-surface-variant">
                    {data.ai.body}
                  </p>
                </div>
                <div className="flex flex-col items-center justify-between gap-space-md rounded-lg bg-surface-container-lowest p-space-md shadow-[0_2px_12px_-2px_rgba(23,23,23,0.04)] sm:flex-row">
                  <div className="flex w-full items-center gap-space-md sm:w-auto">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md bg-surface-container">
                      <Image
                        src={data.ai.recImageUrl}
                        alt={data.ai.recImageAlt}
                        fill
                        className="object-cover"
                        sizes="64px"
                      />
                    </div>
                    <div className="space-y-0.5">
                      <span className="font-label-sm text-label-sm font-semibold uppercase tracking-wider text-secondary">
                        {data.ai.recEyebrow}
                      </span>
                      <h4 className="font-label-lg text-label-lg font-semibold text-on-surface">
                        {data.ai.recTitle}
                      </h4>
                      <p className="font-body-md text-body-md text-on-surface-variant">
                        {data.ai.recMeta}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="flex w-full shrink-0 items-center justify-center gap-1.5 rounded-full bg-primary-container px-space-lg py-2 font-label-md text-label-md font-semibold text-on-primary-container shadow-sm transition-all hover:bg-primary sm:w-auto"
                  >
                    <Ms name="add" className="text-[16px]" />
                    {data.ai.recCta}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 pt-space-xs">
                  {data.ai.pills.map((pill) => (
                    <button
                      key={pill.label}
                      type="button"
                      className="flex items-center gap-1 rounded-full bg-surface-container px-space-md py-1.5 font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-container-high"
                    >
                      <Ms name={pill.icon} className="text-[15px] text-primary" />
                      {pill.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Complete collection */}
              <div className="space-y-space-md pt-space-sm">
                <div className="flex items-baseline justify-between">
                  <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface">
                    {data.collection.title}
                  </h3>
                  <span className="font-label-md text-label-md text-on-surface-variant">
                    {data.collection.subtitle}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-space-md md:grid-cols-3">
                  {data.collection.items.map((item) => (
                    <div
                      key={item.title}
                      className="group flex flex-col justify-between space-y-space-sm rounded-xl bg-surface-container-lowest p-space-md shadow-sm"
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-surface-container">
                        <Image
                          src={item.imageUrl}
                          alt={item.imageAlt}
                          fill
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                          sizes="(max-width: 768px) 100vw, 33vw"
                        />
                      </div>
                      <div className="space-y-1">
                        <p className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
                          {item.brand}
                        </p>
                        <h4 className="line-clamp-1 font-label-lg text-label-lg font-semibold text-on-surface">
                          {item.title}
                        </h4>
                        <p className="font-price-display text-price-display text-on-surface">
                          {formatMoney({ amount: item.price })}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="flex w-full items-center justify-center gap-1 rounded-full bg-surface-container py-2 font-label-md text-label-md font-semibold text-on-surface transition-all hover:bg-inverse-surface hover:text-inverse-on-surface"
                      >
                        <Ms name="add" className="text-[16px]" />
                        Add
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Saved */}
              <div className="space-y-space-md pt-space-sm">
                <div className="flex items-baseline justify-between">
                  <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface">
                    {data.saved.title}
                  </h3>
                  <span className="font-label-md text-label-md text-on-surface-variant">
                    {data.saved.subtitle}
                  </span>
                </div>
                <div className="flex flex-col items-center justify-between gap-space-md rounded-xl bg-surface-container-lowest p-space-md shadow-sm sm:flex-row sm:p-space-lg">
                  <div className="flex w-full items-center gap-space-md sm:w-auto">
                    <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-lg bg-surface-container">
                      <Image
                        src={data.saved.imageUrl}
                        alt={data.saved.imageAlt}
                        fill
                        className="object-cover"
                        sizes="80px"
                      />
                    </div>
                    <div className="space-y-1">
                      <p className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
                        {data.saved.brand}
                      </p>
                      <h4 className="font-label-lg text-label-lg font-semibold text-on-surface">
                        {data.saved.productTitle}
                      </h4>
                      <p className="font-label-md text-label-md text-on-surface-variant">
                        {data.saved.meta}
                      </p>
                      <div className="flex items-baseline gap-2 pt-0.5">
                        <span className="font-price-display text-price-display text-on-surface">
                          {formatMoney({ amount: data.saved.price })}
                        </span>
                        <span className="font-label-sm text-label-sm font-medium text-primary">
                          {data.saved.stock}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex w-full shrink-0 items-center justify-between gap-space-sm sm:w-auto sm:flex-col sm:items-end">
                    <button
                      type="button"
                      className="rounded-full bg-inverse-surface px-space-xl py-2 font-label-md text-label-md font-semibold text-inverse-on-surface shadow-sm transition-all hover:bg-tertiary"
                    >
                      {data.saved.moveCta}
                    </button>
                    <button
                      type="button"
                      className="font-label-md text-label-md text-on-surface-variant transition-colors hover:text-error"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT SUMMARY */}
            <div className="sticky top-28 space-y-space-md lg:col-span-4">
              <div className="space-y-space-md rounded-xl bg-surface-container-lowest p-space-lg shadow-md sm:p-space-xl">
                <div className="flex items-center justify-between pb-space-xs">
                  <h2 className="font-headline-md text-headline-md tracking-tight font-semibold text-on-surface">
                    {data.summary.title}
                  </h2>
                  <span className="rounded-full bg-surface-container px-space-md py-0.5 font-label-md text-label-md font-medium text-on-surface">
                    {data.summary.unitsLabel}
                  </span>
                </div>
                <div className="space-y-space-sm font-body-md text-body-md text-on-surface-variant">
                  {data.summary.lines.map((row) => {
                    if (row.tone === "secondary") {
                      return (
                        <div key={row.label} className="flex items-center justify-between text-secondary">
                          <span>{row.label}</span>
                          <span className="font-medium">{row.amount}</span>
                        </div>
                      );
                    }
                    if (row.tone === "primary") {
                      return (
                        <div
                          key={row.label}
                          className="flex items-center justify-between font-medium text-primary"
                        >
                          <span className="flex items-center gap-1">
                            <span>{row.label}</span>
                            {row.icon ? <Ms name={row.icon} className="text-[14px]" /> : null}
                          </span>
                          <span>{row.amount}</span>
                        </div>
                      );
                    }
                    if (row.tone === "shipping") {
                      return (
                        <div key={row.label} className="flex items-center justify-between">
                          <div className="flex items-center gap-1">
                            <span>{row.label}</span>
                            <Ms
                              name="info"
                              className="cursor-pointer text-[16px] text-on-surface-variant/70"
                            />
                          </div>
                          <span className="font-semibold text-primary">{row.amount}</span>
                        </div>
                      );
                    }
                    if (row.tone === "vat") {
                      return (
                        <div
                          key={row.label}
                          className="flex items-center justify-between font-label-sm text-label-sm"
                        >
                          <span>{row.label}</span>
                          <span className="font-medium text-on-surface">{row.amount}</span>
                        </div>
                      );
                    }
                    return (
                      <div key={row.label} className="flex items-center justify-between">
                        <span>{row.label}</span>
                        <span className="font-medium text-on-surface">{row.amount}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="space-y-1 pt-space-md">
                  <div className="flex items-baseline justify-between">
                    <span className="font-label-lg text-label-lg font-semibold text-on-surface">
                      {data.summary.totalLabel}
                    </span>
                    <span className="font-headline-xl text-headline-xl tracking-tight font-bold text-on-surface">
                      {data.summary.total}
                    </span>
                  </div>
                  <p className="text-right font-label-sm text-label-sm text-on-surface-variant">
                    {data.summary.saveNote}
                  </p>
                </div>
                <div className="space-y-space-sm pt-space-xs">
                  <Link
                    href="/checkout"
                    className="group flex h-14 w-full items-center justify-center gap-2 rounded-full bg-inverse-surface font-label-lg text-label-lg font-bold text-inverse-on-surface shadow-md transition-all hover:bg-tertiary"
                  >
                    <span>{data.summary.checkoutCta}</span>
                    <Ms
                      name="arrow_forward"
                      className="text-[20px] transition-transform group-hover:translate-x-1.5"
                    />
                  </Link>
                  <div className="space-y-2 pt-space-xs text-center">
                    <p className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
                      {data.summary.expressLabel}
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {data.summary.express.map((method) => (
                        <button
                          key={method}
                          type="button"
                          title={`Instant pay with ${method}`}
                          className="flex items-center justify-center rounded-lg bg-surface-container py-2.5 font-label-md text-label-md font-bold text-on-surface transition-colors hover:bg-surface-container-high"
                        >
                          {method}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="space-y-2.5 pt-space-md font-label-md text-label-md text-on-surface-variant">
                  {data.summary.reassurances.map((item) => (
                    <div key={item.label} className="flex items-center gap-2">
                      <Ms name={item.icon} className="text-[18px] text-primary" />
                      <span>{item.label}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-space-md flex items-center gap-space-sm rounded-lg bg-surface-container-low p-space-md">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-container text-on-primary-container">
                    <Ms name="call" className="text-[16px]" />
                  </div>
                  <div className="text-xs">
                    <p className="font-label-sm text-label-sm font-semibold text-on-surface">
                      {data.summary.conciergeTitle}
                    </p>
                    <p className="font-body-md text-body-md text-on-surface-variant">
                      {data.summary.conciergePhone}
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-lg bg-surface-container-lowest px-space-md py-space-sm font-label-sm text-label-sm text-on-surface-variant shadow-sm">
                <Ms name="eco" className="text-[16px] text-primary" />
                <span>{data.summary.eco}</span>
              </div>
            </div>
          </div>

          {/* Trust strip */}
          <div className="mt-space-xl grid grid-cols-1 gap-space-md pt-space-lg sm:grid-cols-2 lg:grid-cols-4">
            {data.trust.map((item) => (
              <div
                key={item.title}
                className="flex items-start gap-space-sm rounded-xl bg-surface-container-lowest p-space-lg shadow-sm"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-fixed text-primary">
                  <Ms name={item.icon} className="text-[20px]" />
                </div>
                <div className="space-y-0.5">
                  <h4 className="font-label-lg text-label-lg font-semibold text-on-surface">
                    {item.title}
                  </h4>
                  <p className="font-body-md text-body-md text-on-surface-variant">{item.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
