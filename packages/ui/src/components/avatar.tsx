import type { ComponentProps } from "react";

import { cn } from "../lib/cn";

export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters =
    words.length > 1
      ? `${words[0]?.[0] ?? ""}${words[1]?.[0] ?? ""}`
      : (words[0] ?? "?").slice(0, 2);
  return letters.toUpperCase();
}

export interface AvatarProps extends ComponentProps<"span"> {
  name: string;
  /** Round for the signed-in user in the top bar; square for members in lists. */
  round?: boolean;
}

/** Initials of a member or of the signed-in user. Decorative: the name is always next to it or in a label. */
export function Avatar({ name, round = false, className, ...props }: AvatarProps) {
  return (
    <span
      data-slot="avatar"
      aria-hidden
      className={cn(
        "border-line bg-surface-2 text-fg inline-flex size-10 shrink-0 items-center justify-center border text-[13px] font-semibold",
        round ? "rounded-pill" : "rounded-md",
        className,
      )}
      {...props}
    >
      {initialsOf(name)}
    </span>
  );
}
