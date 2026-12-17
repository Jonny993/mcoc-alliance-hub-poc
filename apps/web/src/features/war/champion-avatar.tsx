import { championInitials, classColor } from "@mcoc/ui/champion-card";
import { cn } from "@mcoc/ui/lib/cn";

import type { ChampionRef } from "./queries";

/**
 * A champion as a round portrait with a ring in its class colour; initials behind the image
 * so a missing or broken portrait still shows something. Without a champion: an empty slot.
 */
export function ChampionAvatar({
  champion,
  size = 52,
  className,
  label,
}: {
  champion?: ChampionRef | undefined;
  size?: number;
  className?: string | undefined;
  /** Accessible name; omit when the name is written next to the avatar. */
  label?: string | undefined;
}) {
  const style = {
    width: size,
    height: size,
    "--cls": champion ? classColor(champion.championClass) : "var(--line)",
  };
  if (!champion) {
    return (
      <span
        aria-hidden={label ? undefined : true}
        aria-label={label}
        role={label ? "img" : undefined}
        className={cn(
          "rounded-pill border-line bg-surface-2/60 inline-block shrink-0 border-2 border-dashed",
          className,
        )}
        style={style as React.CSSProperties}
      />
    );
  }
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn(
        "rounded-pill bg-surface-2 relative inline-flex shrink-0 items-center justify-center overflow-hidden border-2 border-[var(--cls)]",
        className,
      )}
      style={style as React.CSSProperties}
    >
      <span
        className="text-[length:calc(var(--s)*0.36)] font-bold text-[var(--cls)]"
        style={{ "--s": `${size}px` } as React.CSSProperties}
      >
        {championInitials(champion.name)}
      </span>
      {champion.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- remote portrait shown as is: no optimizer, no quota
        <img
          src={champion.imageUrl}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="absolute inset-0 size-full object-cover"
        />
      )}
    </span>
  );
}
