"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  convertMinorHalfUp,
  findRate,
  majorToMinor,
  minorToMajor,
  readStoredCurrency,
  storeCurrency,
  type DisplayCurrency,
  type FxCatalog,
} from "@/lib/fx";
import { liveFxCurrencies } from "@/services/live/fx-api";

type DisplayMoneyResult = {
  amount: number;
  currency: string;
  estimated: boolean;
  fallback: boolean;
  settlementAmount: number;
  settlementCurrency: string;
};

type CurrencyContextValue = {
  currency: DisplayCurrency;
  setCurrency: (code: DisplayCurrency) => void;
  catalog: FxCatalog | null;
  settlementCurrency: string;
  displayMoney: (amountMajor: number, sourceCurrency?: string) => DisplayMoneyResult;
};

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<DisplayCurrency>("BDT");
  const [catalog, setCatalog] = useState<FxCatalog | null>(null);

  useEffect(() => {
    setCurrencyState(readStoredCurrency("BDT"));
  }, []);

  useEffect(() => {
    const ac = new AbortController();
    liveFxCurrencies({ signal: ac.signal })
      .then((res) => {
        setCatalog(res.data);
        const allowed = res.data.display_currencies ?? [];
        setCurrencyState((prev) => {
          const next = allowed.includes(prev) ? prev : "BDT";
          if (isDisplay(next)) {
            storeCurrency(next);
            return next;
          }
          return "BDT";
        });
      })
      .catch(() => {
        /* offline / API down — stay on BDT */
      });
    return () => ac.abort();
  }, []);

  const setCurrency = useCallback(
    (code: DisplayCurrency) => {
      const allowed = catalog?.display_currencies;
      if (allowed && !allowed.includes(code)) return;
      setCurrencyState(code);
      storeCurrency(code);
    },
    [catalog],
  );

  const displayMoney = useCallback(
    (amountMajor: number, sourceCurrency = "BDT"): DisplayMoneyResult => {
      const settlement = catalog?.settlement_currency ?? "BDT";
      const src = (sourceCurrency || settlement).toUpperCase();
      if (currency === "BDT" || currency === src || !catalog) {
        return {
          amount: amountMajor,
          currency: src === settlement ? settlement : src,
          estimated: false,
          fallback: false,
          settlementAmount: amountMajor,
          settlementCurrency: settlement,
        };
      }

      const row = findRate(catalog, currency);
      if (!row?.fresh || !row.rate) {
        return {
          amount: amountMajor,
          currency: settlement,
          estimated: false,
          fallback: true,
          settlementAmount: amountMajor,
          settlementCurrency: settlement,
        };
      }

      const fromDigits = 2;
      const toDigits = row.fraction_digits ?? 2;
      const minor = majorToMinor(amountMajor, fromDigits);
      const convertedMinor = convertMinorHalfUp(minor, row.rate);
      // same fraction digits for FX-1 currencies
      const scaleAdjust = toDigits - fromDigits;
      const adjusted =
        scaleAdjust === 0
          ? convertedMinor
          : scaleAdjust > 0
            ? convertedMinor * 10 ** scaleAdjust
            : Math.trunc(convertedMinor / 10 ** Math.abs(scaleAdjust));

      return {
        amount: minorToMajor(adjusted, toDigits),
        currency,
        estimated: true,
        fallback: false,
        settlementAmount: amountMajor,
        settlementCurrency: settlement,
      };
    },
    [catalog, currency],
  );

  const value = useMemo(
    () => ({
      currency,
      setCurrency,
      catalog,
      settlementCurrency: catalog?.settlement_currency ?? "BDT",
      displayMoney,
    }),
    [currency, setCurrency, catalog, displayMoney],
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    throw new Error("useCurrency must be used within CurrencyProvider");
  }
  return ctx;
}

function isDisplay(value: string): value is DisplayCurrency {
  return ["BDT", "USD", "EUR", "GBP"].includes(value);
}
