import { championInitials, type ChampionClass } from "./champion-card";
import { ChampionPortrait } from "./champion-portrait";
import { cn } from "../lib/cn";

/** Round portrait with a ring in the champion's class colour; the initials show while it loads. */
export function ChampionAvatar({
  name,
  championClass,
  portraitUrl,
  imageUrl,
  className,
  danger = false,
}: {
  name: string;
  championClass: ChampionClass;
  portraitUrl: string;
  imageUrl: string | null;
  className?: string;
  /** Red ring: the champion is a duplicate. */
  danger?: boolean;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "bg-surface-2 relative inline-flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2",
        className,
      )}
      style={{
        borderColor: danger ? "var(--danger)" : `var(--class-${championClass})`,
        boxShadow: danger ? "0 0 0 2px var(--danger)" : undefined,
      }}
    >
      <span className="heading text-fg-muted text-[11px] normal-case">
        {championInitials(name)}
      </span>
      <ChampionPortrait
        src={portraitUrl}
        fallbackSrc={imageUrl}
        className="absolute inset-0 size-full object-cover"
      />
    </span>
  );
}
