"use client";

import { Button } from "@mcoc/ui/button";
import { Card } from "@mcoc/ui/card";
import { BellRing, X } from "lucide-react";
import { useState } from "react";

import { turnOnWarKinds } from "./actions";
import type { PushConfig } from "./push-client";
import { usePush } from "./push-device";
import { canBeHelped, PushGuide } from "./push-guide";

/**
 * On War and Defense, while war notifications do not arrive here: push is off on this device, or
 * a war plan is switched off for the account. The X hides it only until the next visit, on purpose.
 */
export function PushNotice({ config, planOff }: { config: PushConfig; planOff: boolean }) {
  const push = usePush(config);
  const [closed, setClosed] = useState(false);
  const [open, setOpen] = useState(false);
  const deviceOn = push.status === "on";
  if (closed || !(canBeHelped(push.status) || (deviceOn && planOff))) return null;
  return (
    <Card aria-label="Notifications">
      <div className="flex items-center gap-3">
        <BellRing aria-hidden className="text-accent-ink size-5 shrink-0" />
        <p className="text-body-strong text-fg min-w-0 flex-1">Get war alerts</p>
        <Button
          variant="primary"
          // With push on there is nothing to explain: only the account says no.
          onClick={() => (deviceOn ? void turnOnWarKinds() : setOpen(true))}
        >
          Turn on
        </Button>
        <Button size="icon" variant="ghost" aria-label="Close" onClick={() => setClosed(true)}>
          <X aria-hidden />
        </Button>
      </div>
      {open && <PushGuide push={push} onClose={() => setOpen(false)} />}
    </Card>
  );
}
