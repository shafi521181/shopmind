"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { checkoutDesignFixture as data } from "@/data/fixtures/checkout-design";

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
      aria-hidden
     data-ms={name} />
  );
}

const card =
  "bg-surface-container-lowest rounded-xl p-7 border border-surface-container-high shadow-[0_1px_3px_rgba(0,0,0,0.02)]";
const field =
  "w-full h-11 px-3.5 bg-surface-container-low border border-surface-container-highest rounded-lg text-sm text-on-surface font-body-md focus:bg-surface-container-lowest transition-colors";
const labelCls =
  "block text-xs font-semibold text-on-surface-variant uppercase tracking-wider mb-1.5";

export function CheckoutDesignView() {
  const [checkoutType, setCheckoutType] = useState<"guest" | "member">("guest");
  const [placeType, setPlaceType] = useState(data.address.placeTypes[0] ?? "Home");
  const [shipping, setShipping] = useState<"vip" | "standard">("vip");
  const [payment, setPayment] = useState<"online" | "cod">("online");
  const [promoOn, setPromoOn] = useState(true);

  const [fullName, setFullName] = useState(data.contact.fullName);
  const [mobile, setMobile] = useState(data.contact.mobile);
  const [email, setEmail] = useState(data.contact.email);
  const [recipient, setRecipient] = useState(data.address.recipient);
  const [division, setDivision] = useState(data.address.divisions[0] ?? "");
  const [district, setDistrict] = useState(data.address.districts[0] ?? "");
  const [thana, setThana] = useState(data.address.thanas[0] ?? "");
  const [area, setArea] = useState(data.address.area);
  const [street, setStreet] = useState(data.address.street);
  const [flat, setFlat] = useState(data.address.flat);
  const [postal, setPostal] = useState(data.address.postal);
  const [notes, setNotes] = useState(data.address.notes);

  return (
    <div className="flex-grow bg-surface px-6 py-10">
      <div className="mx-auto max-w-[1200px]">
        {/* Stepper */}
        <section className="mb-10">
          <div className="relative mx-auto flex max-w-2xl items-center justify-between">
            <div className="absolute top-4 right-6 left-6 -z-0 h-px bg-surface-container-highest" />
            {data.steps.map((step) => {
              if (step.state === "done") {
                return (
                  <div key={step.id} className="group relative z-10 flex flex-col items-center">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-container text-xs font-semibold text-on-primary shadow-sm ring-4 ring-surface">
                      <Ms name="check" className="text-sm" />
                    </div>
                    <span className="mt-2 font-label-md text-label-md font-medium text-on-surface">
                      {step.label}
                    </span>
                  </div>
                );
              }
              if (step.state === "active") {
                return (
                  <div key={step.id} className="relative z-10 flex flex-col items-center">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-on-surface text-xs font-semibold text-surface-container-lowest shadow-sm ring-4 ring-surface">
                      {step.id}
                    </div>
                    <span className="mt-2 font-label-md text-label-md font-bold text-on-surface">
                      {step.label}
                    </span>
                  </div>
                );
              }
              return (
                <div key={step.id} className="relative z-10 flex flex-col items-center">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-container-high text-xs font-semibold text-on-surface-variant ring-4 ring-surface">
                    {step.id}
                  </div>
                  <span className="mt-2 font-label-md text-label-md font-medium text-on-surface-variant">
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <div className="flex flex-col items-start gap-10 lg:flex-row">
          {/* LEFT */}
          <div className="w-full space-y-10 lg:w-[64%]">
            {/* Guest / Member */}
            <div className={card}>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-headline-sm text-xl text-on-surface">
                  {data.continueAs.title}
                </h2>
                <span className="text-xs text-on-surface-variant">{data.continueAs.stepHint}</span>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label
                  className={`relative flex cursor-pointer flex-col rounded-lg p-4 transition-all ${
                    checkoutType === "guest"
                      ? "border-2 border-primary-container bg-surface-container-low"
                      : "border border-surface-container-high bg-surface-container-lowest hover:border-outline-variant"
                  }`}
                >
                  <input
                    className="hidden"
                    type="radio"
                    name="checkout_type"
                    value="guest"
                    checked={checkoutType === "guest"}
                    onChange={() => setCheckoutType("guest")}
                  />
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded-full bg-surface-container-lowest ${
                          checkoutType === "guest"
                            ? "border-4 border-primary-container"
                            : "border border-outline-variant"
                        }`}
                      />
                      <span className="font-label-lg text-sm text-on-surface">
                        {data.continueAs.guest.title}
                      </span>
                    </div>
                    <Ms name="bolt" className="text-lg text-primary-container" />
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-on-surface-variant">
                    {data.continueAs.guest.body}
                  </p>
                </label>
                <label
                  className={`relative flex cursor-pointer flex-col rounded-lg p-4 transition-all ${
                    checkoutType === "member"
                      ? "border-2 border-primary-container bg-surface-container-low"
                      : "border border-surface-container-high bg-surface-container-lowest hover:border-outline-variant"
                  }`}
                >
                  <input
                    className="hidden"
                    type="radio"
                    name="checkout_type"
                    value="member"
                    checked={checkoutType === "member"}
                    onChange={() => setCheckoutType("member")}
                  />
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-4 w-4 rounded-full bg-surface-container-lowest ${
                          checkoutType === "member"
                            ? "border-4 border-primary-container"
                            : "border border-outline-variant"
                        }`}
                      />
                      <span className="font-label-lg text-sm text-on-surface">
                        {data.continueAs.member.title}
                      </span>
                    </div>
                    <Ms name="workspace_premium" className="text-lg text-on-surface-variant" />
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-on-surface-variant">
                    {data.continueAs.member.body}
                  </p>
                </label>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-surface-container pt-4 text-xs text-on-surface-variant">
                <span>{data.continueAs.memberPrompt}</span>
                <Link
                  href={data.continueAs.signInHref}
                  className="flex items-center gap-1 font-medium text-primary-container hover:underline"
                >
                  {data.continueAs.signInLabel}
                  <Ms name="arrow_forward" className="text-xs" />
                </Link>
              </div>
            </div>

            {/* Contact */}
            <div className={card}>
              <div className="mb-5 flex items-center gap-2.5 border-b border-surface-container pb-3">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-surface-container-high text-xs font-semibold text-on-surface">
                  1
                </span>
                <h2 className="font-headline-sm text-lg text-on-surface">{data.contact.title}</h2>
              </div>
              <div className="space-y-4">
                <div>
                  <label className={labelCls} htmlFor="checkout-full-name">
                    Full Name
                  </label>
                  <div className="relative">
                    <input
                      id="checkout-full-name"
                      className={field}
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                    />
                    <Ms
                      name="person"
                      className="absolute top-3 right-3 text-base text-on-surface-variant"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label
                        htmlFor="checkout-mobile"
                        className="block text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
                      >
                        Mobile Number
                      </label>
                      <span className="flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                        <Ms name="check_circle" className="text-xs" filled />
                        {data.contact.mobileValid}
                      </span>
                    </div>
                    <div className="flex">
                      <span className="inline-flex items-center rounded-l-lg border border-r-0 border-surface-container-highest bg-surface-container px-3 text-xs font-medium text-on-surface">
                        🇧🇩 +880
                      </span>
                      <input
                        id="checkout-mobile"
                        className="h-11 w-full rounded-r-lg border border-surface-container-highest bg-surface-container-low px-3.5 font-body-md text-sm text-on-surface transition-colors focus:bg-surface-container-lowest"
                        type="tel"
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] text-on-surface-variant">
                      {data.contact.mobileHint}
                    </p>
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="checkout-email">
                      Email Address
                    </label>
                    <div className="relative">
                      <input
                        id="checkout-email"
                        className={field}
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                      <Ms
                        name="mail"
                        className="absolute top-3 right-3 text-base text-on-surface-variant"
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] text-on-surface-variant">
                      {data.contact.emailHint}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Address */}
            <div className={card}>
              <div className="mb-5 flex items-center justify-between border-b border-surface-container pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-surface-container-high text-xs font-semibold text-on-surface">
                    2
                  </span>
                  <h2 className="font-headline-sm text-lg text-on-surface">{data.address.title}</h2>
                </div>
                <div className="flex items-center gap-1.5 rounded-lg bg-surface-container p-1">
                  {data.address.placeTypes.map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setPlaceType(type)}
                      className={`rounded px-2.5 py-1 text-xs font-medium ${
                        placeType === type
                          ? "bg-surface-container-lowest text-on-surface shadow-sm"
                          : "text-on-surface-variant hover:text-on-surface"
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-4">
                <div>
                  <label className={labelCls} htmlFor="checkout-recipient">
                    Recipient Full Name
                  </label>
                  <input
                    id="checkout-recipient"
                    className={field}
                    type="text"
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelCls} htmlFor="checkout-division">
                      Division
                    </label>
                    <div className="relative">
                      <select
                        id="checkout-division"
                        className={`${field} appearance-none`}
                        value={division}
                        onChange={(e) => setDivision(e.target.value)}
                      >
                        {data.address.divisions.map((d) => (
                          <option key={d}>{d}</option>
                        ))}
                      </select>
                      <Ms
                        name="expand_more"
                        className="pointer-events-none absolute top-3 right-3 text-base text-on-surface-variant"
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="checkout-district">
                      District
                    </label>
                    <div className="relative">
                      <select
                        id="checkout-district"
                        className={`${field} appearance-none`}
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                      >
                        {data.address.districts.map((d) => (
                          <option key={d}>{d}</option>
                        ))}
                      </select>
                      <Ms
                        name="expand_more"
                        className="pointer-events-none absolute top-3 right-3 text-base text-on-surface-variant"
                      />
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelCls} htmlFor="checkout-thana">
                      Thana / Upazila
                    </label>
                    <div className="relative">
                      <select
                        id="checkout-thana"
                        className={`${field} appearance-none`}
                        value={thana}
                        onChange={(e) => setThana(e.target.value)}
                      >
                        {data.address.thanas.map((t) => (
                          <option key={t}>{t}</option>
                        ))}
                      </select>
                      <Ms
                        name="expand_more"
                        className="pointer-events-none absolute top-3 right-3 text-base text-on-surface-variant"
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="checkout-area">
                      Area / Locality
                    </label>
                    <input
                      id="checkout-area"
                      className={field}
                      type="text"
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelCls} htmlFor="checkout-street">
                    Street Address / House & Road
                  </label>
                  <input
                    id="checkout-street"
                    className={field}
                    type="text"
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className={labelCls} htmlFor="checkout-flat">
                      Flat / Apartment / Suite (Optional)
                    </label>
                    <input
                      id="checkout-flat"
                      className={field}
                      type="text"
                      value={flat}
                      onChange={(e) => setFlat(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="checkout-postal">
                      Postal Code
                    </label>
                    <input
                      id="checkout-postal"
                      className={field}
                      type="text"
                      value={postal}
                      onChange={(e) => setPostal(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelCls} htmlFor="checkout-notes">
                    Delivery Notes / Dispatch Instructions
                  </label>
                  <textarea
                    id="checkout-notes"
                    className="w-full resize-none rounded-lg border border-surface-container-highest bg-surface-container-low px-3.5 py-2.5 font-body-md text-sm leading-relaxed text-on-surface"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
                <div className="pt-2">
                  <label className="inline-flex cursor-pointer items-center gap-2.5">
                    <input
                      defaultChecked
                      className="h-4 w-4 rounded border-surface-container-highest text-primary-container focus:ring-0"
                      type="checkbox"
                    />
                    <span className="text-xs font-medium text-on-surface">
                      {data.address.saveLabel}
                    </span>
                  </label>
                </div>
              </div>
            </div>

            {/* Delivery speed */}
            <div className={card}>
              <div className="mb-5 flex items-center gap-2.5 border-b border-surface-container pb-3">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-surface-container-high text-xs font-semibold text-on-surface">
                  3
                </span>
                <h2 className="font-headline-sm text-lg text-on-surface">{data.delivery.title}</h2>
              </div>
              <div className="space-y-3.5">
                <label
                  className={`relative flex cursor-pointer items-start gap-4 rounded-xl p-[1.125rem] transition-all ${
                    shipping === "vip"
                      ? "border-2 border-primary-container bg-surface-container-low"
                      : "border border-surface-container-high bg-surface-container-lowest hover:border-outline-variant"
                  }`}
                >
                  <input
                    className="mt-1 h-4 w-4 border-surface-container-highest text-primary-container"
                    type="radio"
                    name="shipping_speed"
                    value="vip"
                    checked={shipping === "vip"}
                    onChange={() => setShipping("vip")}
                  />
                  <div className="flex-grow">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-on-surface">
                          {data.delivery.vip.title}
                        </span>
                        <span className="rounded-full bg-primary-container/10 px-2 py-0.5 text-[11px] font-bold tracking-wider text-primary-container uppercase">
                          {data.delivery.vip.badge}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-bold text-on-surface">
                          {data.delivery.vip.price}
                        </span>
                        <span className="ml-1.5 text-xs text-on-surface-variant line-through">
                          {data.delivery.vip.struck}
                        </span>
                      </div>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-on-surface-variant">
                      {data.delivery.vip.body}
                    </p>
                    <p className="mt-1 text-[11px] font-medium text-primary-container">
                      {data.delivery.vip.waive}
                    </p>
                  </div>
                </label>
                <label
                  className={`relative flex cursor-pointer items-start gap-4 rounded-xl p-[1.125rem] transition-all ${
                    shipping === "standard"
                      ? "border-2 border-primary-container bg-surface-container-low"
                      : "border border-surface-container-high bg-surface-container-lowest hover:border-outline-variant"
                  }`}
                >
                  <input
                    className="mt-1 h-4 w-4 border-surface-container-highest text-primary-container"
                    type="radio"
                    name="shipping_speed"
                    value="standard"
                    checked={shipping === "standard"}
                    onChange={() => setShipping("standard")}
                  />
                  <div className="flex-grow">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-on-surface">
                        {data.delivery.standard.title}
                      </span>
                      <span className="text-sm font-semibold text-on-surface">
                        {data.delivery.standard.price}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-on-surface-variant">
                      {data.delivery.standard.body}
                    </p>
                  </div>
                </label>
              </div>
              <div className="mt-6 border-t border-surface-container pt-4">
                <label className="inline-flex cursor-pointer items-center gap-2.5">
                  <input
                    defaultChecked
                    className="h-4 w-4 rounded border-surface-container-highest text-primary-container focus:ring-0"
                    type="checkbox"
                  />
                  <span className="text-xs font-medium text-on-surface">
                    {data.delivery.billingSame}
                  </span>
                </label>
              </div>
            </div>

            {/* Payment */}
            <div className={card}>
              <div className="mb-5 flex items-center justify-between border-b border-surface-container pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-surface-container-high text-xs font-semibold text-on-surface">
                    4
                  </span>
                  <h2 className="font-headline-sm text-lg text-on-surface">{data.payment.title}</h2>
                </div>
                <span className="rounded bg-surface-container px-2.5 py-1 text-[11px] font-medium text-on-surface-variant">
                  {data.payment.escrowBadge}
                </span>
              </div>
              <div className="mb-5 flex items-center gap-3 rounded-lg border border-surface-container-high bg-surface-container-low p-3.5">
                <Ms name="shield_lock" className="shrink-0 text-xl text-primary-container" />
                <p className="text-xs leading-tight text-on-surface-variant">
                  {data.payment.escrowNote}
                </p>
              </div>
              <div className="space-y-4">
                <div
                  className={`overflow-hidden rounded-xl ${
                    payment === "online"
                      ? "border-2 border-primary-container bg-surface-container-low/40"
                      : "border border-surface-container-high"
                  }`}
                >
                  <label className="flex cursor-pointer items-center justify-between border-b border-surface-container-high bg-surface-container-low p-[1.125rem]">
                    <div className="flex items-center gap-3">
                      <input
                        className="h-4 w-4 border-surface-container-highest text-primary-container"
                        type="radio"
                        name="payment_method"
                        value="online"
                        checked={payment === "online"}
                        onChange={() => setPayment("online")}
                      />
                      <div>
                        <span className="text-sm font-semibold text-on-surface">
                          {data.payment.online.title}
                        </span>
                        <p className="text-xs text-on-surface-variant">
                          {data.payment.online.subtitle}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-primary-container/10 px-2.5 py-1 text-xs font-semibold text-primary-container">
                      {data.payment.online.recommended}
                    </span>
                  </label>
                  {payment === "online" ? (
                    <div className="space-y-4 bg-surface-container-lowest p-5">
                      <div>
                        <span className="mb-2.5 block text-[11px] font-semibold tracking-wider text-on-surface-variant uppercase">
                          {data.payment.online.systemsLabel}
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          {data.payment.online.gateways.map((gw) => (
                            <div
                              key={gw.name}
                              className="flex items-center gap-1.5 rounded-md border border-surface-container-high bg-surface-container-lowest px-3 py-1.5 shadow-sm"
                            >
                              {gw.color ? (
                                <span
                                  className="h-2 w-2 rounded-full"
                                  style={{ backgroundColor: gw.color }}
                                />
                              ) : null}
                              <span className="text-xs font-bold text-on-surface">{gw.name}</span>
                              {gw.tip ? (
                                <span className="rounded bg-primary-fixed px-1 text-[10px] font-medium text-primary-container">
                                  {gw.tip}
                                </span>
                              ) : null}
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-start gap-2.5 rounded-lg bg-surface-container-low p-3 text-xs text-on-surface-variant">
                        <Ms name="info" className="mt-0.5 text-base text-primary-container" />
                        <p className="leading-relaxed">{data.payment.online.info}</p>
                      </div>
                    </div>
                  ) : null}
                </div>
                <div className="overflow-hidden rounded-xl border border-surface-container-high transition-colors hover:border-outline-variant">
                  <label className="flex cursor-pointer items-center justify-between bg-surface-container-lowest p-[1.125rem]">
                    <div className="flex items-center gap-3">
                      <input
                        className="h-4 w-4 border-surface-container-highest text-primary-container"
                        type="radio"
                        name="payment_method"
                        value="cod"
                        checked={payment === "cod"}
                        onChange={() => setPayment("cod")}
                      />
                      <div>
                        <span className="text-sm font-semibold text-on-surface">
                          {data.payment.cod.title}
                        </span>
                        <p className="text-xs text-on-surface-variant">
                          {data.payment.cod.subtitle}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs text-on-surface-variant">
                      {data.payment.cod.availability}
                    </span>
                  </label>
                </div>
              </div>
            </div>

            {/* Consent CTA */}
            <div className="space-y-4 pt-2">
              <p className="text-center text-xs leading-relaxed text-on-surface-variant sm:text-left">
                {data.consent.prefix}{" "}
                {data.consent.links.map((link, i) => (
                  <span key={link.label}>
                    {i === data.consent.links.length - 1 ? "and " : null}
                    <Link
                      href={link.href}
                      className="text-on-surface underline hover:text-primary-container"
                    >
                      {link.label}
                    </Link>
                    {i < data.consent.links.length - 1 ? ", " : ". "}
                  </span>
                ))}
              </p>
              <button
                type="button"
                className="flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-on-surface font-label-lg text-sm tracking-wider text-surface-container-lowest uppercase shadow-md transition-all hover:bg-neutral-800 active:scale-[0.99]"
              >
                <Ms name="lock" className="text-base text-primary-fixed" />
                <span>{data.consent.cta}</span>
                <Ms name="arrow_forward" className="text-base" />
              </button>
              <div className="flex items-center justify-center gap-6 pt-2 text-[11px] text-on-surface-variant">
                {data.consent.reassurances.map((item, i) => (
                  <span key={item.label} className="contents">
                    {i > 0 ? (
                      <span className="h-1 w-1 rounded-full bg-surface-container-highest" />
                    ) : null}
                    <span className="flex items-center gap-1.5">
                      <Ms name={item.icon} className="text-sm text-emerald-700" />
                      {item.label}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT SUMMARY */}
          <aside className="w-full space-y-6 lg:sticky lg:top-28 lg:w-[36%]">
            <div className="rounded-xl border border-surface-container-high bg-surface-container-lowest p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
              <div className="flex items-baseline justify-between border-b border-surface-container pb-4">
                <h3 className="font-headline-sm text-lg text-on-surface">{data.summary.title}</h3>
                <span className="text-xs font-medium text-on-surface-variant">
                  {data.summary.countLabel}
                </span>
              </div>
              <div className="divide-y divide-surface-container">
                {data.summary.items.map((item) => (
                  <div key={item.title} className="flex gap-3.5 py-4">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-surface-container bg-surface-container-low">
                      <Image
                        src={item.imageUrl}
                        alt={item.imageAlt}
                        fill
                        className="object-cover"
                        sizes="64px"
                      />
                      <span className="absolute right-0 bottom-0 rounded-tl bg-on-surface/80 px-1 text-[10px] font-semibold text-surface">
                        {item.qty}
                      </span>
                    </div>
                    <div className="flex flex-grow flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="line-clamp-1 text-xs font-semibold text-on-surface">
                            {item.title}
                          </h4>
                          <p className="text-[11px] text-on-surface-variant">{item.meta}</p>
                        </div>
                        <div className="text-right">
                          <span className="font-price-display whitespace-nowrap text-xs font-bold text-on-surface">
                            {item.price}
                          </span>
                          {item.compareAt ? (
                            <span className="block text-[10px] text-on-surface-variant line-through">
                              {item.compareAt}
                            </span>
                          ) : null}
                        </div>
                      </div>
                      {item.noteTone === "emerald" ? (
                        <div className="mt-1 flex items-center gap-1 text-[10px] font-medium text-emerald-700">
                          <Ms name="local_shipping" className="text-xs" />
                          {item.note}
                        </div>
                      ) : item.noteTone === "secondary" ? (
                        <span className="text-[10px] font-medium text-secondary">{item.note}</span>
                      ) : (
                        <span className="text-[10px] text-on-surface-variant">{item.note}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {promoOn ? (
                <div className="border-t border-surface-container pt-4">
                  <div className="flex items-center justify-between rounded-lg border border-primary-container/20 bg-primary-fixed/30 p-3">
                    <div className="flex items-center gap-2">
                      <Ms name="sell" className="text-base text-primary-container" />
                      <div>
                        <div className="flex items-center gap-1.5 text-xs font-bold text-on-surface">
                          <span>{data.summary.promo.code}</span>
                          <span className="rounded border border-primary-container/30 bg-surface-container-lowest px-1.5 text-[10px] font-normal text-primary-container">
                            Active
                          </span>
                        </div>
                        <p className="text-[10px] text-on-surface-variant">
                          {data.summary.promo.note}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-primary-container">
                        {data.summary.promo.savings}
                      </span>
                      <button
                        type="button"
                        title="Remove promo"
                        onClick={() => setPromoOn(false)}
                        className="text-on-surface-variant hover:text-on-surface"
                      >
                        <Ms name="close" className="text-sm" />
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}

              <div className="mt-5 space-y-2.5 border-t border-surface-container pt-4 text-xs">
                {data.summary.ledger.map((row) => {
                  if (row.tone === "secondary") {
                    return (
                      <div key={row.label} className="flex justify-between text-secondary">
                        <span>{row.label}</span>
                        <span className="font-price-display font-medium">{row.amount}</span>
                      </div>
                    );
                  }
                  if (row.tone === "primary") {
                    return (
                      <div key={row.label} className="flex justify-between text-primary-container">
                        <span>{row.label}</span>
                        <span className="font-price-display font-medium">{row.amount}</span>
                      </div>
                    );
                  }
                  if (row.tone === "shipping") {
                    return (
                      <div key={row.label} className="flex justify-between text-on-surface-variant">
                        <div className="flex items-center gap-1">
                          <span>{row.label}</span>
                          {row.badge ? (
                            <span className="rounded bg-surface-container px-1 text-[10px] text-on-surface">
                              {row.badge}
                            </span>
                          ) : null}
                        </div>
                        <div className="text-right">
                          <span className="font-semibold text-emerald-700">{row.amount}</span>
                          {row.struck ? (
                            <span className="ml-1 text-[11px] text-on-surface-variant line-through">
                              {row.struck}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    );
                  }
                  return (
                    <div
                      key={row.label}
                      className={`flex justify-between text-on-surface-variant ${
                        row.tone === "vat" ? "pb-2" : ""
                      }`}
                    >
                      <span>{row.label}</span>
                      <span className="font-price-display font-medium text-on-surface">
                        {row.amount}
                      </span>
                    </div>
                  );
                })}
                <div className="flex items-baseline justify-between border-t-2 border-surface-container pt-3">
                  <div>
                    <span className="font-headline-md block text-base font-semibold text-on-surface">
                      {data.summary.totalLabel}
                    </span>
                    <span className="text-[11px] text-on-surface-variant">
                      {data.summary.totalHint}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="font-price-display text-2xl font-bold tracking-tight text-on-surface">
                      {data.summary.total}
                    </span>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-[11px] font-medium text-emerald-800">
                  <Ms name="savings" className="text-sm text-emerald-700" filled />
                  <span>{data.summary.saveBanner}</span>
                </div>
              </div>
            </div>

            {/* Promise */}
            <div className="space-y-3.5 rounded-xl border border-surface-container bg-surface-container-low p-5">
              <h4 className="text-xs font-semibold tracking-wider text-on-surface uppercase">
                {data.promise.title}
              </h4>
              <div className="space-y-3 text-xs text-on-surface-variant">
                {data.promise.items.map((item) => (
                  <div key={item.title} className="flex items-start gap-2.5">
                    <Ms name={item.icon} className="mt-0.5 text-base text-primary-container" />
                    <div>
                      <span className="block font-semibold text-on-surface">{item.title}</span>
                      <span
                        className={`text-[11px] ${
                          item.bodyTone === "primary"
                            ? "font-medium text-primary-container"
                            : ""
                        }`}
                      >
                        {item.body}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
