"use client";

import { forwardRef } from "react";

export const AiConciergeLauncher = forwardRef<HTMLButtonElement, { onOpen: () => void }>(
  function AiConciergeLauncher({ onOpen }, ref) {
    return (
      <button
        ref={ref}
        type="button"
        aria-expanded={false}
        aria-haspopup="dialog"
        aria-label="Open shopping assistant"
        className="fixed bottom-6 right-8 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-primary-container text-on-primary shadow-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
        onClick={onOpen}
      >
        <span className="material-symbols-outlined text-[24px]" aria-hidden>auto_awesome</span>
      </button>
    );
  },
);
