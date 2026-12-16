import { Cross } from "lucide-react";

import { cn } from "@/lib/utils";

/** Father photo, or an empty placeholder until a real photo is added. */
export function FatherAvatar({
  name,
  imageUrl,
  className,
  priority = false,
}: {
  name: string;
  imageUrl: string | null;
  className?: string;
  priority?: boolean;
}) {
  return (
    <div
      className={cn(
        "father-ring flex aspect-square shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-gold/60 bg-secondary text-gold",
        className,
      )}
    >
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={name}
          width={320}
          height={320}
          loading={priority ? "eager" : "lazy"}
          className="size-full object-cover"
        />
      ) : (
        <Cross className="size-1/3" strokeWidth={1.5} aria-label={`صورة ${name} غير متوفرة`} />
      )}
    </div>
  );
}
