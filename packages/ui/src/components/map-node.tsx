import { cva } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "../lib/cn";

const nodeVariants = cva(
  "inline-flex cursor-pointer items-center justify-center rounded-md border text-[13px] leading-none font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ink",
  {
    variants: {
      variant: {
        default: "size-10 border-line bg-surface-2 text-fg hover:border-accent-ink",
        mine: "size-10 border-accent bg-accent text-on-accent",
        boss: "h-10 w-[88px] border-line bg-surface-2 text-fg hover:border-accent-ink",
        fight:
          "h-12 min-w-[72px] flex-col gap-[3px] border-accent-ink bg-transparent px-3 text-[15px] text-accent-ink",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface MapNodeProps extends Omit<ComponentProps<"button">, "children"> {
  number: number;
  /** `mine`: assigned to the signed-in player. `boss`: the wide boss node. `fight`: a node in My fights. */
  variant?: "default" | "mine" | "boss" | "fight";
  /** Shown under the node number in the `fight` variant. */
  defender?: string | undefined;
}

/** A war map node: 40px tap target. The label always carries the number, defender and "assigned to you". */
export function MapNode({
  number,
  variant = "default",
  defender,
  className,
  type,
  ...props
}: MapNodeProps) {
  const label = `Node ${number}${defender ? `, ${defender}` : ""}${variant === "mine" ? ", assigned to you" : ""}`;
  return (
    <button
      data-slot="map-node"
      data-variant={variant}
      type={type ?? "button"}
      aria-label={label}
      className={cn(nodeVariants({ variant }), className)}
      {...props}
    >
      {variant === "fight" ? `N${number}` : number}
      {variant === "fight" && defender && (
        <small className="text-fg text-[11px] leading-none font-medium">{defender}</small>
      )}
    </button>
  );
}
