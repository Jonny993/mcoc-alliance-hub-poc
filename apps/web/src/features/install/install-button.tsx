"use client";

import { Button } from "@mcoc/ui/button";
import { Download } from "lucide-react";
import { useState } from "react";

import { InstallSheet } from "./install-sheet";
import { canOfferInstall, useInstallState } from "./install-store";

/** Header icon, there as long as the app runs in a browser. */
export function InstallButton() {
  const state = useInstallState();
  const [open, setOpen] = useState(false);
  if (!state) return null;
  return (
    <>
      {canOfferInstall(state) && (
        <Button size="icon" aria-label="Install the app" onClick={() => setOpen(true)}>
          <Download aria-hidden />
        </Button>
      )}
      <InstallSheet state={state} open={open} onOpenChange={setOpen} />
    </>
  );
}
