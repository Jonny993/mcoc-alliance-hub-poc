"use client";

import { Button } from "@mcoc/ui/button";
import { Card } from "@mcoc/ui/card";
import { Download } from "lucide-react";
import { useState } from "react";

import { InstallSheet } from "./install-sheet";
import { markInstalled, useInstallState } from "./install-store";

/** The permanent entry in Settings. */
export function InstallCard() {
  const state = useInstallState();
  const [open, setOpen] = useState(false);
  return (
    <Card title="Install the app">
      {!state ? (
        <p className="text-small text-fg-muted">Checking this device…</p>
      ) : state.standalone ? (
        <p className="text-small text-fg-muted">You are using the installed app.</p>
      ) : (
        <>
          <p className="text-small text-fg-muted">
            {state.installed
              ? "The app is installed on this device."
              : "Add MCOC Hub to your home screen or desktop."}
          </p>
          <Button
            className="self-start"
            onClick={() => {
              // Asking again means it is not there (any more).
              if (state.installed) markInstalled(false);
              setOpen(true);
            }}
          >
            <Download aria-hidden /> {state.installed ? "Install again" : "How to install"}
          </Button>
          <InstallSheet state={state} open={open} onOpenChange={setOpen} />
        </>
      )}
    </Card>
  );
}
