import { ArrowLeft } from "lucide-react";

import { cn } from "../lib/cn";
import { Button, type ButtonProps } from "./button";

/**
 * Back to where the person came from: a round arrow, icon alone at every width. It is as large as
 * a touch needs but takes the room of a 32px mark, so it can stand in for the logo of a header
 * without moving anything. The arrow has a shaft: a bare chevron means "previous" in the app.
 */
export function BackButton({ className, ...props }: Omit<ButtonProps, "children" | "asChild">) {
  return (
    <Button
      size="icon"
      aria-label="Back"
      title="Back"
      className={cn("rounded-pill -m-1", className)}
      {...props}
    >
      <ArrowLeft aria-hidden />
    </Button>
  );
}
