"use client";

import { useState, type ComponentProps } from "react";

/**
 * A champion portrait that never shows a broken image. It tries `src`, then `fallbackSrc`, then
 * renders nothing, so whatever sits behind it (the initials) stays visible. Server-rendered, so
 * without script a failing `src` simply leaves the initials.
 */
export function ChampionPortrait({
  src,
  fallbackSrc,
  alt = "",
  ...props
}: {
  src: string;
  fallbackSrc?: string | null | undefined;
} & Omit<ComponentProps<"img">, "src">) {
  const [failed, setFailed] = useState<readonly string[]>([]);
  const next = [src, fallbackSrc].find(
    (candidate): candidate is string => Boolean(candidate) && !failed.includes(candidate as string),
  );
  if (!next) return null;
  return (
    <img
      key={next}
      src={next}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed((list) => [...list, next])}
      {...props}
    />
  );
}
