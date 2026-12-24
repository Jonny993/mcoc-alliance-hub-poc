"use client";

import { Button } from "@mcoc/ui/button";
import { StepGuide, type GuideStep } from "@mcoc/ui/step-guide";
import { Check, Download, EllipsisVertical, Share, Smartphone, SquarePlus } from "lucide-react";

import type { Platform } from "./browser";
import { markInstalled, promptInstall, type InstallState } from "./install-store";
import { OpenInBrowser } from "./open-in-browser";

const openIt: GuideStep = {
  title: "Open MCOC Hub from your Home Screen",
  body: "You may have to sign in once more there.",
  icon: <Smartphone />,
};

/** The steps by hand, where the browser has no install button of its own. */
const manualSteps: Record<Platform, GuideStep[]> = {
  ios: [
    {
      title: "Tap the Share button",
      body: "It is next to the address bar. In Safari it may be inside the ⋯ or ☰ menu.",
      icon: <Share />,
    },
    {
      title: "Tap Add to Home Screen",
      body: "Scroll down the list. If you do not see it, tap View More first.",
      icon: <SquarePlus />,
    },
    { title: "Tap Add", body: "Leave Open as Web App switched on.", icon: <Check /> },
    openIt,
  ],
  android: [
    { title: "Open the browser menu", body: "The ⋮ button.", icon: <EllipsisVertical /> },
    { title: "Tap Install app or Add to Home screen", icon: <SquarePlus /> },
    { title: "Confirm with Install", icon: <Check /> },
    openIt,
  ],
  "mac-safari": [
    { title: "Open the File menu of Safari", icon: <EllipsisVertical /> },
    { title: "Choose Add to Dock", icon: <SquarePlus /> },
    { title: "Open MCOC Hub from the Dock", body: "Sign in once more there.", icon: <Check /> },
  ],
  desktop: [
    {
      title: "Use the install icon in the address bar",
      body: "In Chrome or Edge, at the right of the address.",
      icon: <Download />,
    },
  ],
};

/** How to install on this device: one tap where possible, else illustrated steps. */
export function InstallGuide({ state, onDone }: { state: InstallState; onDone: () => void }) {
  if (state.inApp) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-small text-fg-muted">
          This app&apos;s browser cannot install. Open the page in Safari or Chrome first.
        </p>
        <OpenInBrowser platform={state.platform} />
      </div>
    );
  }
  if (state.native) {
    return (
      <Button
        variant="primary"
        size="lg"
        onClick={async () => {
          await promptInstall();
          onDone();
        }}
      >
        <Download aria-hidden /> Install app
      </Button>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <StepGuide steps={manualSteps[state.platform]} />
      {/* A browser tab cannot see what is on the Home Screen: the person says so. */}
      <Button
        variant="ghost"
        onClick={() => {
          markInstalled(true);
          onDone();
        }}
      >
        I already installed it
      </Button>
    </div>
  );
}
