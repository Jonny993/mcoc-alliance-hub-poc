import { championInitials, type ChampionClass } from "./champion-card";
import { ChampionPortrait } from "./champion-portrait";
import { GlobalMark } from "./global-mark";
import { cn } from "../lib/cn";
import type { ComponentProps } from "react";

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

/** The champion's portrait, with the war global's icon on its corner when `globalIcon` is given. */
export function GlobalAvatar({
  champion,
  globalIcon,
  danger = false,
  className,
}: {
  champion: Omit<ComponentProps<typeof ChampionAvatar>, "className" | "danger">;
  /** The icon of the global that applies to this champion; leave it out when none does. */
  globalIcon?: string | undefined;
  danger?: boolean;
  className?: string;
}) {
  return (
    <span className="relative inline-flex shrink-0">
      <ChampionAvatar
        name={champion.name}
        championClass={champion.championClass}
        portraitUrl={champion.portraitUrl}
        imageUrl={champion.imageUrl}
        danger={danger}
        {...(className === undefined ? {} : { className })}
      />
      {globalIcon !== undefined && (
        <GlobalMark src={globalIcon} data-global className="absolute -bottom-1 -left-1 size-4" />
      )}
    </span>
  );
}
