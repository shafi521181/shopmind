"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { registrationDesignFixture as data } from "@/data/fixtures/registration-design";

function Ms({ name, className = "" }: { name: string; className?: string }) {
  return (
    <span className={`material-symbols-outlined ${className}`} aria-hidden data-ms={name} />
  );
}

function ReqPill({
  ok,
  icon,
  label,
}: {
  ok: boolean;
  icon: string;
  label: string;
}) {
  return (
    <div
      className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-colors ${
        ok
          ? "bg-primary-fixed text-on-primary-fixed"
          : "bg-surface-container-low text-on-surface-variant"
      }`}
    >
      <Ms name={icon} className="text-[14px]" />
      <span className="font-label-sm text-[11px]">{label}</span>
    </div>
  );
}

export function RegistrationDesignView() {
  const [fullName, setFullName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [terms, setTerms] = useState(false);
  const [newsletter, setNewsletter] = useState(false);
  const [prefs, setPrefs] = useState<Record<string, boolean>>({});

  const pwChecks = useMemo(() => {
    const hasLength = password.length >= 8;
    const hasCase = /[A-Z]/.test(password) && /[a-z]/.test(password);
    const hasNumOrSym = /[0-9!@#$%^&*(),.?":{}|<>]/.test(password);
    const lowRisk = password.length >= 10 && (hasCase || hasNumOrSym);
    return { hasLength, hasCase, hasNumOrSym, lowRisk };
  }, [password]);

  const idFeedback = useMemo(() => {
    const val = identifier.trim();
    const isBDMobile = /^(\+?880|01)[3-9]\d{8}$/.test(val.replace(/[\s-]/g, ""));
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
    if (isBDMobile) {
      return {
        valid: true,
        badge: "Verified Bangladesh Mobile Format",
        badgeClass:
          "font-label-sm text-[10px] tracking-wider uppercase px-2 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed font-semibold",
      };
    }
    if (isEmail) {
      const isCorporate = !/(gmail|yahoo|hotmail|outlook)\.com$/i.test(val);
      return {
        valid: true,
        badge: isCorporate
          ? "Verified Corporate Identity Domain"
          : "Personal Mail Recognized",
        badgeClass:
          "font-label-sm text-[10px] tracking-wider uppercase px-2 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed font-semibold",
      };
    }
    return {
      valid: false,
      badge: "Valid BD Mobile or Corporate Domain",
      badgeClass:
        "font-label-sm text-[10px] tracking-wider uppercase px-2 py-0.5 rounded-full bg-surface-container-high text-on-surface-variant font-medium",
    };
  }, [identifier]);

  const togglePref = (label: string) => {
    setPrefs((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  return (
    <main className="flex flex-1 flex-col justify-center bg-surface">
      <div className="flex w-full flex-col">
        <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-center px-margin-sm py-space-md lg:px-margin lg:py-space-lg">
          <div className="grid grid-cols-1 items-stretch gap-space-lg lg:grid-cols-12 lg:gap-gutter">
            {/* Left craftsmanship panel */}
            <div className="relative flex min-h-[520px] flex-col justify-between overflow-hidden rounded-2xl bg-surface-container-highest p-space-lg shadow-xl lg:col-span-6 lg:min-h-[820px] lg:p-space-xl xl:col-span-6">
              <div
                className="absolute inset-0 h-full w-full bg-cover bg-center"
                style={{ backgroundImage: `url('${data.panel.imageUrl}')` }}
                role="img"
                aria-label="Artisan hands inspecting leather and brass acoustic components"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-on-background/95 via-on-background/40 to-on-background/30 mix-blend-multiply" />
              <div className="absolute inset-0 bg-gradient-to-r from-primary/20 via-transparent to-transparent" />

              <div className="relative z-10 flex items-center justify-between">
                <div className="flex items-center gap-space-xs rounded-full bg-surface-container-lowest/15 px-3 py-1.5 shadow-sm backdrop-blur-md">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-secondary-container" />
                  <span className="font-label-sm text-label-sm tracking-widest text-on-primary uppercase">
                    {data.panel.liveBadge}
                  </span>
                </div>
                <span className="font-label-sm text-label-sm tracking-widest text-on-primary/70 uppercase">
                  {data.panel.geo}
                </span>
              </div>

              <div className="relative z-10 my-auto max-w-lg py-space-xl">
                <div className="mb-4 inline-flex items-center gap-2">
                  <span className="h-[1px] w-8 bg-secondary-fixed" />
                  <span className="font-label-sm text-label-sm tracking-[0.25em] text-secondary-fixed uppercase">
                    {data.panel.eyebrow}
                  </span>
                </div>
                <h2 className="mb-space-md font-headline-2xl text-headline-2xl-mobile leading-tight font-medium tracking-tight text-on-primary lg:text-headline-2xl">
                  {data.panel.titleLead} <br className="hidden sm:inline" />
                  <span className="font-normal text-primary-fixed italic">
                    {data.panel.titleAccent}
                  </span>
                </h2>
                <p className="mb-space-lg font-body-lg text-body-lg font-light leading-relaxed text-on-primary/85">
                  {data.panel.blurb}
                </p>
                <div className="grid grid-cols-2 gap-space-md pt-space-xs">
                  {data.panel.features.map((feature) => (
                    <div
                      key={feature.label}
                      className="rounded-xl bg-surface-container-lowest/10 p-3.5 backdrop-blur-md"
                    >
                      <span className="block font-label-sm text-label-sm tracking-wider text-secondary-fixed uppercase">
                        {feature.label}
                      </span>
                      <span className="font-body-md text-body-md font-medium text-on-primary">
                        {feature.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="relative z-10 flex flex-wrap items-center justify-between gap-space-sm rounded-xl bg-surface-container-lowest/15 p-space-md pt-space-md backdrop-blur-md">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-container-lowest shadow-md">
                    <Ms name="workspace_premium" className="text-[22px] text-primary" />
                  </div>
                  <div>
                    <p className="font-label-sm text-label-sm font-semibold tracking-wider text-on-primary uppercase">
                      {data.panel.tierTitle}
                    </p>
                    <p className="font-label-sm text-label-sm text-on-primary/75">
                      {data.panel.tierBlurb}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 rounded-full bg-primary-fixed/20 px-3 py-1 font-label-sm text-label-sm text-on-primary">
                  <Ms name="verified" className="text-[15px] text-secondary-fixed" />
                  <span>{data.panel.invite}</span>
                </div>
              </div>
            </div>

            {/* Right registration canvas */}
            <div className="flex flex-col justify-between rounded-2xl bg-surface-container-lowest p-space-lg shadow-sm lg:col-span-6 lg:p-space-xl xl:col-span-6">
              <div className="flex items-center justify-between pb-space-md">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-fixed">
                    <Ms name="auto_awesome" className="text-[18px] text-primary" />
                  </div>
                  <span className="font-label-sm text-label-sm font-semibold tracking-[0.2em] text-on-surface-variant uppercase">
                    {data.form.enrollLabel}
                  </span>
                </div>
                <Link
                  href={data.form.signInHref}
                  className="group inline-flex items-center gap-1.5 font-label-md text-label-md text-primary transition-colors hover:text-on-primary-fixed-variant"
                >
                  <span className="text-on-surface-variant">{data.form.already}</span>
                  <span className="font-semibold underline decoration-primary/40 underline-offset-4 group-hover:decoration-primary">
                    {data.form.signIn}
                  </span>
                  <Ms
                    name="arrow_forward"
                    className="text-[16px] transition-transform group-hover:translate-x-0.5"
                  />
                </Link>
              </div>

              <div className="my-space-sm space-y-space-md">
                <div>
                  <span className="mb-1 block font-label-sm text-label-sm font-semibold tracking-widest text-secondary uppercase">
                    {data.form.eyebrow}
                  </span>
                  <h1 className="font-headline-lg text-headline-lg-mobile font-serif tracking-tight text-on-surface lg:text-headline-lg">
                    {data.form.title}
                  </h1>
                  <p className="mt-1.5 font-body-md text-body-md text-on-surface-variant">
                    {data.form.blurb}
                  </p>
                </div>

                <form
                  className="space-y-space-md pt-space-xs"
                  onSubmit={(e) => e.preventDefault()}
                >
                  <div className="space-y-1.5">
                    <label
                      className="block font-label-md text-label-md font-medium text-on-surface"
                      htmlFor="full-name"
                    >
                      {data.form.nameLabel}{" "}
                      <span className="text-[11px] font-normal text-on-surface-variant">
                        {data.form.nameHint}
                      </span>
                    </label>
                    <div className="relative">
                      <Ms
                        name="badge"
                        className="absolute top-1/2 left-3.5 -translate-y-1/2 text-[20px] text-on-surface-variant"
                      />
                      <input
                        id="full-name"
                        required
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={data.form.namePlaceholder}
                        className="w-full rounded-xl bg-surface-container-low py-3 pr-4 pl-11 font-body-md text-body-md text-on-surface transition-all placeholder:text-on-surface-variant/60 focus:bg-surface-container-lowest focus:shadow-[0_0_0_3px_rgba(86,52,217,0.12)] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        className="font-label-md text-label-md font-medium text-on-surface"
                        htmlFor="identifier"
                      >
                        {data.form.idLabel}
                      </label>
                      <span className={idFeedback.badgeClass}>{idFeedback.badge}</span>
                    </div>
                    <div className="relative">
                      <Ms
                        name="alternate_email"
                        className="absolute top-1/2 left-3.5 -translate-y-1/2 text-[20px] text-on-surface-variant"
                      />
                      <input
                        id="identifier"
                        required
                        type="text"
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder={data.form.idPlaceholder}
                        className="w-full rounded-xl bg-surface-container-low py-3 pr-10 pl-11 font-body-md text-body-md text-on-surface transition-all placeholder:text-on-surface-variant/60 focus:bg-surface-container-lowest focus:shadow-[0_0_0_3px_rgba(86,52,217,0.12)] focus:outline-none"
                      />
                      <Ms
                        name="check_circle"
                        className={`absolute top-1/2 right-3.5 -translate-y-1/2 text-[20px] text-primary transition-opacity ${
                          idFeedback.valid ? "opacity-100" : "opacity-0"
                        }`}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label
                      className="block font-label-md text-label-md font-medium text-on-surface"
                      htmlFor="password"
                    >
                      {data.form.passwordLabel}
                    </label>
                    <div className="relative">
                      <Ms
                        name="key"
                        className="absolute top-1/2 left-3.5 -translate-y-1/2 text-[20px] text-on-surface-variant"
                      />
                      <input
                        id="password"
                        required
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="w-full rounded-xl bg-surface-container-low py-3 pr-12 pl-11 font-body-md text-body-md text-on-surface transition-all placeholder:text-on-surface-variant/60 focus:bg-surface-container-lowest focus:shadow-[0_0_0_3px_rgba(86,52,217,0.12)] focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label="Toggle password visibility"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute top-1/2 right-3.5 -translate-y-1/2 text-on-surface-variant hover:text-on-surface focus:outline-none"
                      >
                        <Ms
                          name={showPassword ? "visibility_off" : "visibility"}
                          className="text-[20px]"
                        />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
                      <ReqPill ok={pwChecks.hasLength} icon="check" label="8+ Characters" />
                      <ReqPill ok={pwChecks.hasCase} icon="check" label="Upper & Lower" />
                      <ReqPill ok={pwChecks.hasNumOrSym} icon="check" label="Num or Symbol" />
                      <ReqPill ok={pwChecks.lowRisk} icon="shield" label="Low Risk" />
                    </div>
                  </div>

                  <div className="space-y-2 pt-space-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-label-md text-label-md font-medium text-on-surface">
                        {data.form.interestsLabel}
                      </span>
                      <span className="font-label-sm text-[11px] text-on-surface-variant">
                        {data.form.interestsHint}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {data.form.preferences.map((pref) => {
                        const selected = !!prefs[pref.label];
                        return (
                          <button
                            key={pref.label}
                            type="button"
                            onClick={() => togglePref(pref.label)}
                            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 font-label-md text-label-md transition-all ${
                              selected
                                ? "bg-primary-container text-on-primary"
                                : "bg-surface-container-low text-on-surface hover:bg-surface-container-high"
                            }`}
                          >
                            <Ms
                              name={pref.icon}
                              className={`text-[14px] ${
                                selected ? "text-on-primary" : "text-primary"
                              }`}
                            />
                            <span>{pref.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-3 pt-2">
                    <label className="group flex cursor-pointer items-start gap-3">
                      <div className="relative mt-0.5 flex items-center">
                        <input
                          type="checkbox"
                          required
                          checked={terms}
                          onChange={(e) => setTerms(e.target.checked)}
                          className="peer h-5 w-5 appearance-none rounded-md bg-surface-container-high transition-all checked:bg-on-surface focus:outline-none"
                        />
                        <Ms
                          name="check"
                          className="pointer-events-none absolute inset-0 hidden text-center text-[16px] leading-5 text-on-primary peer-checked:block"
                        />
                      </div>
                      <span className="font-body-md text-body-md leading-tight text-on-surface-variant transition-colors group-hover:text-on-surface">
                        I agree to the{" "}
                        <Link
                          href="/terms"
                          className="font-medium text-on-surface underline hover:text-primary"
                        >
                          Terms of Patronage
                        </Link>{" "}
                        and acknowledge the{" "}
                        <Link
                          href="/privacy"
                          className="font-medium text-on-surface underline hover:text-primary"
                        >
                          Privacy Charter
                        </Link>{" "}
                        and NBR Mushak-6.3 tax protocol.
                      </span>
                    </label>
                    <label className="group flex cursor-pointer items-start gap-3">
                      <div className="relative mt-0.5 flex items-center">
                        <input
                          type="checkbox"
                          checked={newsletter}
                          onChange={(e) => setNewsletter(e.target.checked)}
                          className="peer h-5 w-5 appearance-none rounded-md bg-surface-container-high transition-all checked:bg-primary-container focus:outline-none"
                        />
                        <Ms
                          name="check"
                          className="pointer-events-none absolute inset-0 hidden text-center text-[16px] leading-5 text-on-primary peer-checked:block"
                        />
                      </div>
                      <span className="font-body-md text-body-md leading-tight text-on-surface-variant transition-colors group-hover:text-on-surface">
                        Receive our private Friday morning architectural gazette and curated
                        acquisition previews{" "}
                        <span className="text-[12px] text-on-surface-variant/75">
                          (No spam, unbundle anytime)
                        </span>
                        .
                      </span>
                    </label>
                  </div>

                  <div className="pt-space-sm">
                    <button
                      type="submit"
                      className="flex w-full items-center justify-center gap-2 rounded-full bg-on-background px-6 py-4 font-label-lg text-label-lg text-on-primary shadow-md transition-all hover:bg-neutral-800 hover:shadow-lg active:scale-[0.99]"
                    >
                      <span>{data.form.submit}</span>
                      <Ms name="arrow_forward" className="text-[18px]" />
                    </button>
                  </div>
                </form>
              </div>

              <div className="mt-space-sm rounded-xl bg-surface-container-low/70 p-3.5 pt-space-md">
                <div className="grid grid-cols-2 gap-2 text-center md:grid-cols-4">
                  {data.trust.map((item) => (
                    <div key={item.title} className="flex flex-col items-center p-1.5">
                      <Ms name={item.icon} className="mb-1 text-[18px] text-primary" />
                      <span className="font-label-sm text-[10px] leading-tight font-semibold text-on-surface uppercase">
                        {item.title}
                      </span>
                      <span className="font-label-sm text-[9px] text-on-surface-variant">
                        {item.blurb}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
