import type { ComponentProps } from "react";

import { cn } from "../lib/cn";

/** A boxed message about the page: why it is read-only, what is missing, what still has to be done. It can hold actions below the words. */
export function Notice({
  tone = "muted",
  className,
  ...props
}: ComponentProps<"div"> & { tone?: "muted" | "danger" }) {
  return (
    <div
      data-slot="notice"
      className={cn(
        "rounded-card bg-surface text-body border p-4",
        tone === "danger" ? "border-danger text-danger" : "border-line text-fg-muted",
        className,
      )}
      {...props}
    />
  );
}
