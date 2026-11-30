import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/cn";

export function CategoryCard({
  title,
  href,
  imageUrl,
  imageAlt,
  subtitle,
  className,
  featured = false,
}: {
  title: string;
  href: string;
  imageUrl: string;
  imageAlt: string;
  subtitle?: string;
  className?: string;
  featured?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group relative flex min-h-[220px] flex-col justify-end overflow-hidden rounded-2xl p-6 text-[#ffffff] shadow-[var(--shadow-soft)]",
        featured && "md:min-h-[300px]",
        className,
      )}
    >
      <Image
        src={imageUrl}
        alt={imageAlt}
        fill
        sizes="(max-width: 768px) 100vw, 33vw"
        className="object-cover transition duration-700 group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-inverse/85 via-inverse/30 to-transparent" />
      <div className="relative z-10">
        <h3 className="typo-editorial text-[length:var(--text-headline-sm)]">{title}</h3>
        {subtitle ? (
          <p className="mt-1 text-[length:var(--text-body-md)] text-[#ffffff]/85">{subtitle}</p>
        ) : null}
      </div>
    </Link>
  );
}
