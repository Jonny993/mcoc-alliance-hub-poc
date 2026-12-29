import { CircleHelp } from "lucide-react";
import type { ComponentProps, ElementType } from "react";

import { cn } from "../lib/cn";
import { Button } from "./button";

export interface HelpButtonProps extends Omit<ComponentProps<"a">, "children"> {
  /** Where the guide opens for this screen. */
  href: string;
  /** The link component of the app (`next/link`), so the page changes without a reload. */
  linkAs?: ElementType;
}

/**
 * The "?" beside a screen title: a round icon that opens the part of the guide about this screen.
 * Meant for `PageTitle`'s `help` slot.
 */
export function HelpButton({
  href,
  linkAs: LinkComponent = "a",
  className,
  ...props
}: HelpButtonProps) {
  return (
    // A pixel up: the capitals of a title sit above the middle of their line, so the icon only
    // looks level with them from there.
    <Button
      asChild
      size="icon"
      variant="ghost"
      className={cn("rounded-pill size-8 -translate-y-px", className)}
    >
      <LinkComponent href={href} aria-label="Help" title="Help" {...props}>
        <CircleHelp aria-hidden />
      </LinkComponent>
    </Button>
  );
}
