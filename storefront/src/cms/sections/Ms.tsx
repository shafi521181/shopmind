/** Decorative Material Symbol — ligature via CSS content (see globals.css data-ms). */
export function Ms({ name, className = "" }: { name: string; className?: string }) {
  return (
    <span className={`material-symbols-outlined ${className}`} data-ms={name} aria-hidden />
  );
}
