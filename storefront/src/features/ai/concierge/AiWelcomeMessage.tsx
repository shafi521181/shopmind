export function AiWelcomeMessage({ customerName }: { customerName: string | null }) {
  return (
    <div className="flex items-start gap-space-sm">
      <div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-container">
        <span className="material-symbols-outlined text-[14px] text-on-primary" aria-hidden>auto_awesome</span>
      </div>
      <div className="flex max-w-[88%] flex-col gap-space-xs">
        <div className="rounded-xl rounded-tl-sm bg-surface-container-low p-space-md text-on-surface shadow-sm">
          <p className="font-body-md text-body-md leading-relaxed">
            Hello{customerName ? `, ${customerName}` : ""}. I can look up published products, prices, and stock status.
          </p>
        </div>
        <span className="px-1 font-label-sm text-on-surface-variant">Catalog assistant</span>
      </div>
    </div>
  );
}
