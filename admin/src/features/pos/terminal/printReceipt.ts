/** Browser-print fallback for thermal receipts (POS-HW-1). Not a direct ESC/POS adapter. */
export function printReceipt(paperWidthMm: 58 | 80 = 80): void {
  const root = document.documentElement;
  root.style.setProperty("--pos-receipt-width", `${paperWidthMm}mm`);
  document.body.classList.add("pos-printing");
  document.body.dataset.posPaper = String(paperWidthMm);
  const cleanup = () => {
    document.body.classList.remove("pos-printing");
    delete document.body.dataset.posPaper;
    window.removeEventListener("afterprint", cleanup);
  };
  window.addEventListener("afterprint", cleanup);
  window.print();
  window.setTimeout(cleanup, 1000);
}
