import Image from "next/image";
import { cn } from "@/lib/cn";
import { Skeleton } from "@/components/ui/Skeleton";

export function ProductImage({
  src,
  alt,
  className,
  priority = false,
  sizes = "(max-width: 768px) 50vw, 25vw",
}: {
  src?: string;
  alt: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
}) {
  if (!src) {
    return <Skeleton className={cn("aspect-[4/5] w-full", className)} />;
  }

  return (
    <div className={cn("relative aspect-[4/5] overflow-hidden rounded-2xl bg-surface-low", className)}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        className="object-cover transition duration-500 group-hover:scale-105"
      />
    </div>
  );
}
