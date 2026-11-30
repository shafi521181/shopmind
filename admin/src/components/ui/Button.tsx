import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "icon";

const styles: Record<Variant, string> = {
  primary:
    "bg-[var(--color-primary)] text-white shadow-[var(--shadow-sm)] hover:bg-[var(--color-primary-hover)] disabled:opacity-50",
  secondary:
    "border border-[var(--color-border)] bg-white text-[var(--color-text-primary)] hover:border-[var(--color-primary)]/35 hover:text-[var(--color-primary)] disabled:opacity-50",
  ghost:
    "bg-transparent text-[var(--color-text-primary)] hover:bg-white/80 disabled:opacity-50",
  danger:
    "bg-[var(--color-danger)] text-white hover:brightness-95 disabled:opacity-50",
};

const sizes: Record<Size, string> = {
  sm: "rounded-[var(--radius-md)] px-2.5 py-1.5 text-xs font-semibold",
  md: "rounded-[var(--radius-md)] px-3.5 py-2 text-sm font-semibold",
  icon: "rounded-[var(--radius-md)] p-2 text-sm font-semibold",
};

/** Primary / secondary / ghost / danger — M2 enterprise buttons */
export function Button({
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
}) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 admin-transition ${styles[variant]} ${sizes[size]} ${className}`}
      type="button"
      {...props}
    />
  );
}

export function PrimaryButton(
  props: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className"> & {
    className?: string;
    size?: Size;
  },
) {
  return <Button variant="primary" {...props} />;
}

export function SecondaryButton(
  props: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className"> & {
    className?: string;
    size?: Size;
  },
) {
  return <Button variant="secondary" {...props} />;
}

export function IconButton({
  label,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; className?: string }) {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      className={`!rounded-full ${className}`}
      {...props}
    />
  );
}
