import { CirclePlus, Pencil, Trash2 } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "../lib/cn";
import { Button, type ButtonProps } from "./button";

const icons = { add: CirclePlus, edit: Pencil, remove: Trash2 };

export interface ActionButtonProps extends Omit<ButtonProps, "asChild" | "children" | "size"> {
  action: keyof typeof icons;
  /** What it does, for example "Edit" or "Start a season". Always its accessible name. */
  label: string;
  size?: "sm" | "md";
  /** The icon alone at every size, for a place too narrow for the label. */
  iconOnly?: boolean;
  /** After the label, for example the chevron of a menu. */
  children?: ReactNode;
}

/**
 * Add, edit or remove something: the icon alone on phone, icon and label from the tablet up. Not
 * for the buttons of a dialog footer, which keep their words.
 */
export function ActionButton({
  action,
  label,
  size = "md",
  iconOnly = false,
  variant = action === "remove" ? "danger" : "secondary",
  loading = false,
  title = label,
  className,
  children,
  ...props
}: ActionButtonProps) {
  const Icon = icons[action];
  return (
    <Button
      size={size}
      variant={variant}
      loading={loading}
      title={title}
      // Square on phone, unless something follows the label.
      className={cn(
        "max-md:gap-1",
        !children && "max-md:w-10 max-md:px-0",
        !children && size === "sm" && "max-md:h-10",
        !children && iconOnly && "w-10 gap-1 px-0",
        !children && iconOnly && size === "sm" && "h-10",
        className,
      )}
      {...props}
    >
      {!loading && <Icon aria-hidden />}
      <span className={iconOnly ? "sr-only" : "max-md:sr-only"}>{label}</span>
      {children}
    </Button>
  );
}
