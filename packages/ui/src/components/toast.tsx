"use client";

import type { ComponentProps } from "react";
import { Toaster as Sonner, toast } from "sonner";

/** Call `toast("Saved")`, `toast.success(...)` or `toast.error(...)` from anywhere in the app. */
export { toast };

/**
 * Mount once near the root of the app. Toasts use the design tokens, so they follow the theme.
 * Placed at the bottom centre on phone, above the bottom navigation.
 */
export function Toaster({ ...props }: ComponentProps<typeof Sonner>) {
  return (
    <Sonner
      position="bottom-center"
      offset={{ bottom: "calc(var(--spacing-nav-bottom, 64px) + 16px)" }}
      mobileOffset={{ bottom: "calc(var(--spacing-nav-bottom, 64px) + 16px)" }}
      toastOptions={{
        classNames: {
          toast:
            "!rounded-md !border !border-line !bg-surface !text-fg !shadow-xl !font-sans !text-[14px]",
          description: "!text-fg-muted",
          actionButton: "!bg-accent !text-on-accent",
          cancelButton: "!bg-surface-2 !text-fg",
        },
      }}
      style={
        {
          "--normal-bg": "var(--surface)",
          "--normal-text": "var(--text)",
          "--normal-border": "var(--line)",
        } as React.CSSProperties
      }
      {...props}
    />
  );
}
