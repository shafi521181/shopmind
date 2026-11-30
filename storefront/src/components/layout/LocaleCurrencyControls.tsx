"use client";

import { useShell } from "@/providers/ShellProvider";
import { useCurrency } from "@/providers/CurrencyProvider";
import { cn } from "@/lib/cn";
import type { DisplayCurrency } from "@/lib/fx";

export function LocaleCurrencyControls({ className }: { className?: string }) {
  const { locale, setLocale, setCurrency: setShellCurrency } = useShell();
  const { currency, setCurrency, catalog } = useCurrency();
  const options = (catalog?.display_currencies ?? ["BDT", "USD", "EUR", "GBP"]).filter(
    (c): c is DisplayCurrency => ["BDT", "USD", "EUR", "GBP"].includes(c),
  );

  return (
    <div
      className={cn(
        "flex items-center gap-2 text-[length:var(--text-label-sm)] text-[var(--color-inverse-fg)]/90",
        className,
      )}
    >
      <div className="inline-flex items-center rounded-full bg-white/10 p-0.5" role="group" aria-label="Language">
        <button
          type="button"
          className={cn(
            "min-h-8 rounded-full px-2.5 font-semibold transition",
            locale === "en" ? "bg-white text-inverse" : "hover:bg-white/10",
          )}
          aria-pressed={locale === "en"}
          onClick={() => setLocale("en")}
        >
          EN
        </button>
        <button
          type="button"
          className={cn(
            "min-h-8 rounded-full px-2.5 font-semibold transition",
            locale === "bn" ? "bg-white text-inverse" : "hover:bg-white/10",
          )}
          aria-pressed={locale === "bn"}
          onClick={() => setLocale("bn")}
        >
          বাংলা
        </button>
      </div>
      <span className="text-[#ffffff]/40" aria-hidden>
        |
      </span>
      <label className="inline-flex items-center gap-1 font-semibold">
        <span className="sr-only">Display currency</span>
        <select
          className="min-h-8 rounded-full border-0 bg-white/10 px-2 font-semibold text-[var(--color-inverse-fg)]"
          value={currency}
          aria-label="Display currency"
          title="Display currency (checkout remains BDT)"
          onChange={(e) => {
            const next = e.target.value as DisplayCurrency;
            setCurrency(next);
            setShellCurrency(next);
          }}
        >
          {options.map((code) => (
            <option key={code} value={code} className="text-charcoal">
              {code}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
