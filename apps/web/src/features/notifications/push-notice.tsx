"use client";

import { Button } from "@mcoc/ui/button";
import { Card } from "@mcoc/ui/card";
import { BellRing, X } from "lucide-react";
import { useState } from "react";

import type { PushConfig } from "./push-client";
import { usePush } from "./push-device";
import { canBeHelped, PushGuide, readDeviceFlag, setDeviceFlag } from "./push-guide";

/** One for War and Defense: closed on a page, it is closed on both. */
const CLOSED_KEY = "mcoc-push-notice";

/** On the war pages, while this device does not receive notifications. */
export function PushNotice({ config }: { config: PushConfig }) {
  const push = usePush(config);
  const [closed, setClosed] = useState(false);
  const [open, setOpen] = useState(false);
  // The status is only known in the browser, so the flag can be read here too.
  if (!canBeHelped(push.status) || closed || readDeviceFlag(CLOSED_KEY)) return null;
  return (
    <Card aria-label="Notifications">
      <div className="flex items-center gap-3">
        <BellRing aria-hidden className="text-accent-ink size-5 shrink-0" />
        <p className="text-body-strong text-fg min-w-0 flex-1">Get war alerts</p>
        <Button variant="primary" onClick={() => setOpen(true)}>
          Turn on
        </Button>
        <Button
          size="icon"
          variant="ghost"
          aria-label="Close"
          onClick={() => {
            setDeviceFlag(CLOSED_KEY);
            setClosed(true);
          }}
        >
          <X aria-hidden />
        </Button>
      </div>
      {open && <PushGuide push={push} onClose={() => setOpen(false)} />}
    </Card>
  );
}
