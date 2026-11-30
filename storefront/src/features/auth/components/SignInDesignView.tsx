"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signInDesignFixture as data } from "@/data/fixtures/sign-in-design";
import { ApiError } from "@/lib/api-client";
import { checkoutFixturesEnabled } from "@/lib/integration-mode";
import { clearLiveAccountCache } from "@/features/account/use-storefront-session";
import { liveLogin } from "@/services/live/auth-api";
import { liveMergeCart } from "@/services/live/cart-api";

function Ms({ name, className = "" }: { name: string; className?: string }) {
  return (
    <span className={`material-symbols-outlined ${className}`} aria-hidden data-ms={name} />
  );
}

export function SignInDesignView() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [lang, setLang] = useState<"en" | "bn">("en");
  const [btnText, setBtnText] = useState<string>(data.form.submitIdle);
  const [btnBusy, setBtnBusy] = useState(false);
  const [btnGranted, setBtnGranted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    document.documentElement.setAttribute("data-shopmind-auth-ready", "1");
    return () => {
      document.documentElement.removeAttribute("data-shopmind-auth-ready");
    };
  }, []);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (btnBusy) return;
    setFormError(null);
    if (checkoutFixturesEnabled()) {
      setFormError("Live sign-in is required before a real cart can be merged.");
      return;
    }
    setBtnBusy(true);
    setBtnGranted(false);
    setBtnText(data.form.submitVerifying);
    try {
      await liveLogin(identifier.trim(), password, { remember, portal: "customer" });
      clearLiveAccountCache();
      await liveMergeCart().catch(() => undefined);
      const { syncGuestWishlistAfterLogin } = await import("@/services/wishlist");
      await syncGuestWishlistAfterLogin().catch(() => undefined);
      window.dispatchEvent(new Event("shopmind:cart-refresh"));
      window.dispatchEvent(new Event("shopmind:wishlist-refresh"));
      setBtnText(data.form.submitGranted);
      setBtnGranted(true);
      const next = new URLSearchParams(window.location.search).get("next");
      const dest = next && next.startsWith("/") && !next.startsWith("//") ? next : "/cart";
      router.push(dest);
    } catch (err) {
      setBtnText(data.form.submitIdle);
      setBtnBusy(false);
      setFormError(err instanceof ApiError ? err.message : "Sign-in failed.");
    }
  };

  return (
    <main className="flex flex-1 flex-col justify-center bg-surface">
      <div className="flex w-full flex-col">
        <div className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-[1440px] flex-col items-stretch lg:flex-row">
          {/* Left cinematic panel */}
          <div className="relative flex min-h-[520px] w-full flex-col justify-between overflow-hidden rounded-b-3xl p-8 shadow-xl lg:min-h-full lg:w-[52%] lg:rounded-r-3xl lg:rounded-b-none lg:p-14 lg:shadow-2xl">
            <div
              className="absolute inset-0 h-full w-full bg-cover bg-center transition-transform duration-1000 ease-out hover:scale-105"
              style={{ backgroundImage: `url('${data.panel.imageUrl}')` }}
              role="img"
              aria-label="Dhaka atelier desk with headphones, ceramic lamp, and leather journal"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-inverse-surface/95 via-inverse-surface/40 to-inverse-surface/20 mix-blend-multiply" />
            <div className="absolute inset-0 bg-gradient-to-tr from-primary-container/20 via-transparent to-secondary-container/10" />

            <div className="relative z-10 flex items-center justify-between">
              <div className="inline-flex items-center gap-2 rounded-full bg-surface-container-lowest/15 px-3 py-1.5 shadow-sm backdrop-blur-md">
                <span className="h-2 w-2 animate-pulse rounded-full bg-secondary-container" />
                <span className="font-label-sm text-label-sm font-medium tracking-widest text-on-primary uppercase">
                  {data.panel.badge}
                </span>
              </div>
              <div className="hidden font-label-sm text-label-sm tracking-widest text-on-primary/70 uppercase sm:block">
                {data.panel.geo}
              </div>
            </div>

            <div className="relative z-10 mt-auto max-w-xl space-y-6 pt-24 pb-8">
              <div className="h-[2px] w-12 bg-secondary-container" />
              <h2 className="font-headline-2xl font-serif text-headline-xl leading-tight tracking-tight text-inverse-on-surface drop-shadow-sm lg:text-headline-2xl">
                {data.panel.titleLead}
                <br />
                <span className="font-normal text-secondary-fixed italic">
                  {data.panel.titleAccent}
                </span>
              </h2>
              <p className="max-w-lg font-body-lg text-body-lg font-light leading-relaxed text-inverse-on-surface/90">
                {data.panel.blurb}
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2 font-label-md text-label-md text-inverse-on-surface/80">
                <div className="flex items-center gap-2">
                  <Ms name="temp_preferences_custom" className="text-[18px] text-secondary-fixed" />
                  <span>{data.panel.statusLeft}</span>
                </div>
                <span className="text-inverse-on-surface/30">•</span>
                <div className="flex items-center gap-2">
                  <Ms name="diamond" className="text-[18px] text-secondary-fixed" />
                  <span>{data.panel.statusRight}</span>
                </div>
              </div>
            </div>

            <div className="relative z-10 flex items-center justify-between pt-6 font-label-sm text-label-sm text-inverse-on-surface/60">
              <div className="flex items-center gap-2 tracking-wider uppercase">
                <Ms name="pin_drop" className="text-[14px]" />
                <span>{data.panel.location}</span>
              </div>
              <span className="font-mono text-[10px] tracking-widest">{data.panel.ref}</span>
            </div>
          </div>

          {/* Right auth sanctum */}
          <div className="flex w-full flex-col justify-between bg-surface px-6 py-10 sm:px-12 lg:w-[48%] lg:px-16 lg:py-14 xl:px-20">
            <div className="mb-8 flex items-center justify-between">
              <Link
                href={data.form.backHref}
                className="group inline-flex items-center gap-2 font-label-md text-label-md text-on-surface-variant transition-colors hover:text-on-surface"
              >
                <Ms
                  name="arrow_back"
                  className="text-[18px] transition-transform duration-300 group-hover:-translate-x-1"
                />
                <span className="font-medium tracking-wide">{data.form.backLabel}</span>
              </Link>
              <div className="inline-flex items-center rounded-full bg-surface-container-high/60 p-1 shadow-inner">
                <button
                  type="button"
                  onClick={() => setLang("en")}
                  className={`rounded-full px-3 py-1 font-label-sm text-label-sm transition-all ${
                    lang === "en"
                      ? "bg-surface-container-lowest font-semibold text-on-surface shadow-sm"
                      : "font-medium text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLang("bn")}
                  className={`rounded-full px-3 py-1 font-label-sm text-label-sm transition-all ${
                    lang === "bn"
                      ? "bg-surface-container-lowest font-semibold text-on-surface shadow-sm"
                      : "font-medium text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  বাংলা
                </button>
              </div>
            </div>

            <div className="mx-auto my-auto w-full max-w-md space-y-7">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary-container" />
                  <span className="font-label-sm text-label-sm font-semibold tracking-[0.2em] text-primary uppercase">
                    {data.form.portal}
                  </span>
                </div>
                <h1 className="font-headline-xl font-serif text-headline-xl tracking-tight text-on-surface">
                  {data.form.title}
                </h1>
                <p className="font-body-md text-body-md leading-relaxed text-on-surface-variant">
                  {data.form.blurb}
                </p>
              </div>

              <form method="post" action="#" className="space-y-5" onSubmit={onSubmit} data-shopmind-auth-form="1">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="identifier"
                      className="font-label-md text-label-md font-semibold tracking-wide text-on-surface"
                    >
                      {data.form.idLabel}
                    </label>
                    <span className="inline-flex items-center gap-1 font-label-sm text-label-sm text-on-surface-variant/80">
                      <Ms name="verified" className="text-[14px] text-primary" />
                      <span>Protected</span>
                    </span>
                  </div>
                  <div className="relative flex items-center">
                    <input
                      id="identifier"
                      name="identifier"
                      required
                      type="text"
                      autoComplete="username"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder={data.form.idPlaceholder}
                      suppressHydrationWarning
                      className="h-12 w-full rounded-xl bg-surface-container-lowest px-4 pr-11 font-body-md text-body-md text-on-surface shadow-sm transition-all duration-200 placeholder:text-on-surface-variant/40 focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary-container/30 focus:outline-none"
                    />
                    <Ms
                      name="shield"
                      className="pointer-events-none absolute right-3.5 text-[20px] text-on-surface-variant/60"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="password"
                      className="font-label-md text-label-md font-semibold tracking-wide text-on-surface"
                    >
                      {data.form.passwordLabel}
                    </label>
                    <Link
                      href={data.form.forgotHref}
                      className="font-label-md text-label-md text-on-surface-variant underline decoration-outline-variant underline-offset-4 transition-colors hover:text-primary"
                    >
                      {data.form.forgotLabel}
                    </Link>
                  </div>
                  <div className="relative flex items-center">
                    <input
                      id="password"
                      name="password"
                      required
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      suppressHydrationWarning
                      className="h-12 w-full rounded-xl bg-surface-container-lowest px-4 pr-11 font-body-md text-body-md text-on-surface shadow-sm transition-all duration-200 placeholder:text-on-surface-variant/40 focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary-container/30 focus:outline-none"
                    />
                    <button
                      type="button"
                      aria-label="Toggle password visibility"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 rounded-lg p-1 text-on-surface-variant transition-colors hover:text-on-surface focus:outline-none"
                    >
                      <Ms
                        name={showPassword ? "visibility_off" : "visibility"}
                        className="text-[20px]"
                      />
                    </button>
                  </div>
                </div>

                <div className="flex flex-col items-start justify-between gap-3 pt-1 sm:flex-row sm:items-center">
                  <label className="group inline-flex cursor-pointer items-center gap-2.5 select-none">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                      suppressHydrationWarning
                      className="h-4 w-4 cursor-pointer rounded bg-surface-container-lowest text-inverse-surface accent-inverse-surface focus:ring-0 focus:outline-none"
                    />
                    <span className="font-label-md text-label-md text-on-surface-variant transition-colors group-hover:text-on-surface">
                      {data.form.remember}
                    </span>
                    <span
                      className="material-symbols-outlined cursor-help text-[15px] text-on-surface-variant/60"
                      title="Recommended on trusted personal devices only"
                    >
                      info
                    </span>
                  </label>
                  <Link
                    href={data.form.otpHref}
                    className="group flex items-center gap-1 font-label-md text-label-md font-medium text-primary transition-colors hover:text-on-primary-fixed-variant"
                  >
                    <span>{data.form.otpLabel}</span>
                    <Ms
                      name="arrow_forward"
                      className="text-[16px] transition-transform duration-300 group-hover:translate-x-1"
                    />
                  </Link>
                </div>

                {formError ? (
                  <p className="font-body-md text-body-md text-error" role="alert">
                    {formError}
                  </p>
                ) : null}
                <button
                  type="submit"
                  disabled={btnBusy}
                  className={`mt-2 flex h-13 w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 font-label-lg text-label-lg font-semibold tracking-wide text-inverse-on-surface shadow-md transition-all duration-200 hover:shadow-lg active:scale-[0.99] ${
                    btnGranted
                      ? "bg-primary"
                      : "bg-inverse-surface hover:bg-on-background"
                  } ${btnBusy ? "cursor-wait opacity-80" : ""}`}
                >
                  <Ms name="lock" className="text-[18px]" />
                  <span>{btnText}</span>
                </button>
              </form>

              <div className="relative flex items-center justify-center py-2">
                <div className="absolute inset-0 flex items-center">
                  <div className="h-[1px] w-full bg-surface-container-highest" />
                </div>
                <span className="relative bg-surface px-4 font-label-sm text-label-sm tracking-wider text-on-surface-variant uppercase">
                  {data.form.divider}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <button
                  type="button"
                  className="flex h-11 items-center justify-center gap-2.5 rounded-xl bg-surface-container-lowest px-4 font-label-md text-label-md font-medium text-on-surface shadow-sm transition-all duration-200 hover:bg-surface-container"
                >
                  <svg aria-hidden="true" className="h-4 w-4" viewBox="0 0 24 24">
                    <path
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      fill="#4285F4"
                    />
                    <path
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      fill="#34A853"
                    />
                    <path
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                      fill="#FBBC05"
                    />
                    <path
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                      fill="#EA4335"
                    />
                  </svg>
                  <span>Google</span>
                </button>
                <button
                  type="button"
                  className="flex h-11 items-center justify-center gap-2.5 rounded-xl bg-surface-container-lowest px-4 font-label-md text-label-md font-medium text-on-surface shadow-sm transition-all duration-200 hover:bg-surface-container"
                >
                  <svg
                    aria-hidden="true"
                    className="h-4 w-4 fill-current"
                    viewBox="0 0 24 24"
                  >
                    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.62-.75 1.04-1.8 0.93-2.85-.9.04-2 .6-2.64 1.35-.56.65-.98 1.7-0.87 2.72 1 .08 1.96-.47 2.58-1.22z" />
                  </svg>
                  <span>Apple</span>
                </button>
              </div>

              <div className="space-y-3 rounded-2xl bg-surface-container-low p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="font-label-md text-label-md font-medium text-on-surface">
                    {data.form.registerPrompt}
                  </span>
                  <Link
                    href={data.form.registerHref}
                    className="flex items-center gap-0.5 font-label-md text-label-md font-semibold text-primary transition-colors hover:text-on-primary-fixed-variant"
                  >
                    <span>{data.form.registerCta}</span>
                    <Ms name="chevron_right" className="text-[16px]" />
                  </Link>
                </div>
                <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-3">
                  {data.form.benefits.map((benefit) => (
                    <div
                      key={benefit.label}
                      className="flex items-center gap-1.5 rounded-lg bg-surface-container-lowest/80 px-2.5 py-1.5 font-label-sm text-[11px] text-on-surface-variant"
                    >
                      <Ms
                        name={benefit.icon}
                        className={`text-[14px] ${
                          benefit.tone === "secondary"
                            ? "text-secondary"
                            : benefit.tone === "container"
                              ? "text-primary-container"
                              : "text-primary"
                        }`}
                      />
                      <span className="truncate">{benefit.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-8 space-y-2 pt-4 text-center">
              <p className="mx-auto max-w-sm font-label-sm text-label-sm leading-normal text-on-surface-variant">
                Protected by 256-bit bank-grade encryption &amp; NBR Tax-compliant escrow protocol.
                <br className="hidden sm:inline" />
                <Link
                  href="/terms"
                  className="font-medium text-on-surface underline underline-offset-2 transition-colors hover:text-primary"
                >
                  Terms of Patronage
                </Link>{" "}
                •{" "}
                <Link
                  href="/privacy"
                  className="font-medium text-on-surface underline underline-offset-2 transition-colors hover:text-primary"
                >
                  Privacy Charter
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
