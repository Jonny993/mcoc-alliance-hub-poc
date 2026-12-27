"use client";

import { Gem } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { cn } from "../lib/cn";
import type { FocusTint } from "../lib/focus-tints";
import { classColor, type ChampionClass } from "./champion-card";

/** A white icon on a small dark chip, so it reads on every theme. */
export function IconChip({
  url,
  className,
  championClass,
  tint,
}: {
  url: string | undefined | null;
  className?: string;
  championClass?: ChampionClass | null | undefined;
  /** A fixed gradient and border (the stat focus colours) instead of the class colour. */
  tint?: FocusTint | undefined;
}) {
  const [failed, setFailed] = useState(false);
  if (!url || failed) return null;
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-md",
        tint && "border",
        className,
      )}
      style={
        tint
          ? { background: `linear-gradient(${tint.from}, ${tint.to})`, borderColor: tint.to }
          : {
              background: `color-mix(in srgb, ${championClass ? classColor(championClass) : "#4a5170"} 30%, #0b0e1a)`,
            }
      }
    >
      <img src={url} alt="" loading="lazy" onError={() => setFailed(true)} className="size-3/4" />
    </span>
  );
}

/** The relic picture on a round, class-coloured backdrop; the art may stand out of the circle. */
export function RelicArt({
  url,
  className,
}: {
  url?: string | null | undefined;
  /** Size and shape; an 80px circle by default. */
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    // It may have failed before this script ran: that error is never reported.
    if (image.current?.complete && image.current.naturalWidth === 0) setFailed(true);
  }, []);
  return (
    <span
      aria-hidden
      className={cn(
        "relative flex size-20 shrink-0 items-center justify-center rounded-full border-2 border-[var(--cls)]",
        className,
      )}
      style={{
        background:
          "radial-gradient(circle at 50% 40%, color-mix(in srgb, var(--cls) 38%, var(--surface)) 0%, var(--surface) 100%)",
      }}
    >
      {url && !failed ? (
        <img
          ref={image}
          src={url}
          alt=""
          loading="lazy"
          onError={() => setFailed(true)}
          className="absolute inset-0 size-full scale-[1.12] object-contain"
        />
      ) : (
        <Gem className="size-2/5 text-[var(--cls)] opacity-70" />
      )}
    </span>
  );
}
