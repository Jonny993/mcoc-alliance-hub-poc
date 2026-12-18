"use client";

import { Cpu, Dna, Eye, FlaskConical, Orbit, Swords, type LucideIcon } from "lucide-react";
import { createContext, useContext, useState, type ComponentProps } from "react";

import { cn } from "../lib/cn";
import { classColor, type ChampionClass } from "./champion-card";

/**
 * Fallback symbols for the six classes (lucide glyphs), shown when no original icon URL is
 * available. The game's own artwork is never stored in this repository: the Kabam terms do not
 * allow extracting or redistributing it.
 */
export const classIcons: Record<ChampionClass, LucideIcon> = {
  cosmic: Orbit,
  tech: Cpu,
  mutant: Dna,
  skill: Swords,
  science: FlaskConical,
  mystic: Eye,
};

export type ClassIconUrls = Partial<Record<ChampionClass, string | null | undefined>>;

const ClassIconUrlsContext = createContext<ClassIconUrls>({});

/**
 * Supplies the original class icons (URLs on the wiki's image host, like champion portraits)
 * to every ClassIcon, ClassBadge and BanChip below it. Without a URL, or if it fails to load,
 * the fallback symbol is shown.
 */
export function ClassIconProvider({
  urls,
  children,
}: {
  urls: ClassIconUrls;
  children: React.ReactNode;
}) {
  return <ClassIconUrlsContext.Provider value={urls}>{children}</ClassIconUrlsContext.Provider>;
}

export interface ClassIconProps extends Omit<ComponentProps<"span">, "children"> {
  championClass: ChampionClass;
  /** Icon size in px; the tile is a bit larger. */
  size?: number;
  /** Accessible name. Leave out when the class name is written next to it. */
  label?: string | undefined;
  /** Original icon URL; overrides the one from ClassIconProvider. */
  imageUrl?: string | null | undefined;
}

/** The class icon: the original image when a URL is known, else a symbol on a class-coloured tile. */
export function ClassIcon({
  championClass,
  size = 18,
  label,
  imageUrl,
  className,
  style,
  ...props
}: ClassIconProps) {
  const urls = useContext(ClassIconUrlsContext);
  const url = imageUrl ?? urls[championClass];
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = Boolean(url) && failedUrl !== url;
  const Glyph = classIcons[championClass];
  const box = size * 1.6;
  return (
    <span
      data-slot="class-icon"
      data-class={championClass}
      data-source={showImage ? "image" : "symbol"}
      className={cn("inline-flex shrink-0 items-center justify-center rounded-md", className)}
      style={{
        width: box,
        height: box,
        ...(showImage
          ? {}
          : {
              color: classColor(championClass),
              background: `color-mix(in srgb, ${classColor(championClass)} 18%, transparent)`,
              border: `1px solid color-mix(in srgb, ${classColor(championClass)} 55%, transparent)`,
            }),
        ...style,
      }}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      {...props}
    >
      {showImage ? (
        <img
          src={url as string}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(url as string)}
          className="size-full object-contain"
        />
      ) : (
        <Glyph aria-hidden size={size} strokeWidth={1.9} />
      )}
    </span>
  );
}
