"use client";

import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@mcoc/ui/sheet";

import { InstallGuide } from "./install-guide";
import type { InstallState } from "./install-store";

export function InstallSheet({
  state,
  open,
  onOpenChange,
}: {
  state: InstallState;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        className="overflow-y-auto"
        // It opens by itself: no button should look already chosen.
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (event.target as HTMLElement).focus({ preventScroll: true });
        }}
      >
        <SheetTitle>Install the app</SheetTitle>
        <SheetDescription>
          Open MCOC Hub from your home screen, full screen and without signing in every time.
        </SheetDescription>
        <InstallGuide state={state} onDone={() => onOpenChange(false)} />
      </SheetContent>
    </Sheet>
  );
}
