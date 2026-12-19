"use client";

import { cn } from "@mcoc/ui/lib/cn";
import { Globe } from "lucide-react";
import { useState, type ComponentProps } from "react";

/**
 * The war's "global" marker: the original game icon, served like the class icons. Until the icon
 * is in the asset store (or when it fails to load) a plain globe symbol shows instead.
 */
export function GlobalMark({
  src,
  className,
  ...props
}: { src: string } & Omit<ComponentProps<"img">, "src" | "alt">) {
  const [failed, setFailed] = useState(false);
  if (failed) return <Globe aria-hidden className={className} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- art from our own asset route
    <img
      src={src}
      alt=""
      aria-hidden
      className={cn("object-contain", className)}
      onError={() => setFailed(true)}
      {...props}
    />
  );
}
