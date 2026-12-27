"use client";

import { Switch as SwitchPrimitive } from "radix-ui";
import { useId, type ComponentProps, type ReactNode } from "react";

import { cn } from "../lib/cn";

/** An on/off setting that applies at once. Give it a name with `aria-label`, or use `SwitchRow`. */
export function Switch({ className, ...props }: ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "rounded-pill border-fg-muted/60 bg-surface-2 data-[state=checked]:border-accent data-[state=checked]:bg-accent focus-visible:outline-accent-ink relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-45",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="bg-fg-muted data-[state=checked]:bg-on-accent block size-5 translate-x-[3px] rounded-full transition-transform data-[state=checked]:translate-x-[23px]" />
    </SwitchPrimitive.Root>
  );
}

export interface SwitchRowProps extends Omit<
  ComponentProps<typeof SwitchPrimitive.Root>,
  "title" | "id" | "children"
> {
  title: ReactNode;
  description?: ReactNode;
  /** A button about the setting, before the switch. */
  action?: ReactNode;
}

/** A setting in a list: what it is, what it does, and its switch. The words can be tapped too. */
export function SwitchRow({ title, description, action, className, ...props }: SwitchRowProps) {
  const id = useId();
  return (
    <div data-slot="switch-row" className={cn("flex items-center gap-3 py-3", className)}>
      <label htmlFor={id} className="flex min-w-0 flex-1 cursor-pointer flex-col gap-0.5">
        <span id={`${id}-title`} className="text-body-strong text-fg">
          {title}
        </span>
        {description != null && (
          <span id={`${id}-description`} className="text-small text-fg-muted">
            {description}
          </span>
        )}
      </label>
      {action}
      <Switch
        id={id}
        aria-labelledby={`${id}-title`}
        aria-describedby={description != null ? `${id}-description` : undefined}
        {...props}
      />
    </div>
  );
}
