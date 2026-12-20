"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";

import { cn } from "../lib/cn";

/**
 * A champion portrait that never shows a broken image. It tries `src`, then `fallbackSrc`, then
 * renders nothing, so whatever sits behind it (the initials) stays visible. While an image is
 * still loading a soft pulse covers the initials and the portrait fades in, so cards do not flick
 * from initials to picture one by one. Server-rendered, so without script a failing `src` simply
 * leaves the initials and a working one shows at once.
 */
export function ChampionPortrait({
  src,
  fallbackSrc,
  alt = "",
  className,
  ...props
}: {
  src: string;
  fallbackSrc?: string | null | undefined;
} & Omit<ComponentProps<"img">, "src">) {
  const [failed, setFailed] = useState<readonly string[]>([]);
  /** The image the page is waiting for; `undefined` until script runs (then the image shows as is). */
  const [waiting, setWaiting] = useState<string | undefined>();
  const [armed, setArmed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  const next = [src, fallbackSrc].find(
    (candidate): candidate is string => Boolean(candidate) && !failed.includes(candidate as string),
  );

  useEffect(() => {
    setArmed(true);
    const img = ref.current;
    if (!img || !next) return;
    if (img.complete) {
      // Already done (cache, or loaded before this script ran): a broken one is a failure.
      if (img.naturalWidth === 0) setFailed((list) => [...list, next]);
      setWaiting(undefined);
    } else {
      setWaiting(next);
    }
  }, [next]);

  if (!next) return null;
  const loading = armed && waiting === next;
  return (
    <>
      {loading && (
        <span
          aria-hidden
          data-slot="portrait-loading"
          className="bg-surface-2 absolute inset-0 animate-pulse"
        />
      )}
      <img
        ref={ref}
        key={next}
        src={next}
        alt={alt}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={() => setWaiting(undefined)}
        onError={() => {
          setWaiting(undefined);
          setFailed((list) => [...list, next]);
        }}
        className={cn("transition-opacity duration-300", loading && "opacity-0", className)}
        {...props}
      />
    </>
  );
}
