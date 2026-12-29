"use client";

import { Button } from "@mcoc/ui/button";
import { Panel, PanelBody, PanelFooter, PanelHeader } from "@mcoc/ui/panel";
import { StepGuide } from "@mcoc/ui/step-guide";
import { BellRing } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { unblockSteps } from "@/features/guide/content";
import { manualSteps } from "@/features/install/install-guide";
import { markAsked, useInstallState } from "@/features/install/install-store";
import { OpenInBrowser } from "@/features/install/open-in-browser";

import { turnOnWarKinds } from "./actions";
import type { PushConfig, PushStatus } from "./push-client";
import { usePush } from "./push-device";

/** Set on this device, not on the account: the permission is a matter of each device. */
const SEEN_KEY = "mcoc-push-guide";

/** The states a person can do something about. */
export function canBeHelped(status: PushStatus | undefined): boolean {
  return status === "off" || status === "blocked" || status === "needs-install";
}

function readDeviceFlag(key: string): boolean {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function setDeviceFlag(key: string) {
  try {
    localStorage.setItem(key, "1");
  } catch {
    // Private mode: it shows again after a reload.
  }
}

/** What to do on this device to receive notifications. Mount it to open it. */
export function PushGuide({
  push,
  onClose,
}: {
  push: ReturnType<typeof usePush>;
  onClose: () => void;
}) {
  const { status, busy, failed, change } = push;
  const install = useInstallState();
  const platform = install?.platform ?? "desktop";
  const blocked = status === "blocked";

  // Done: nothing left to explain.
  useEffect(() => {
    if (status === "on") onClose();
  }, [status, onClose]);
  // The steps to install are here: the offer to install need not come on top later.
  useEffect(() => {
    if (status === "needs-install") markAsked();
  }, [status]);

  return (
    <Panel onClose={onClose}>
      <PanelHeader title={blocked ? "Notifications are blocked" : "Turn on notifications"} />
      {status === "needs-install" ? (
        <PanelBody>
          <p className="text-small text-fg-muted">
            On iPhone and iPad they work only in the app on your Home Screen. Install it, open it
            and go to Settings there.
          </p>
          {install?.inApp ? (
            <OpenInBrowser platform={platform} />
          ) : (
            <StepGuide steps={manualSteps.ios} />
          )}
        </PanelBody>
      ) : blocked ? (
        <PanelBody>
          <p className="text-small text-fg-muted">
            Your device will not ask again: allow them in its settings.
          </p>
          <StepGuide
            steps={
              unblockSteps[platform === "ios" || platform === "android" ? platform : "computer"]
            }
          />
        </PanelBody>
      ) : (
        <PanelBody>
          <div className="my-auto flex flex-col items-center gap-4 text-center">
            <span className="bg-accent-soft text-accent-ink flex size-20 items-center justify-center rounded-md">
              <BellRing aria-hidden className="size-10" />
            </span>
            <p className="text-body-strong text-fg">Never miss a war</p>
            <p className="text-small text-fg-muted">
              War plan, defense and attack reminders, even with the app closed. Tap the button, then
              Allow.
            </p>
          </div>
        </PanelBody>
      )}
      <PanelFooter
        message={
          failed && (
            <p role="alert" className="text-small text-danger">
              It did not work on this device. Try again in a moment.
            </p>
          )
        }
      >
        {status === "off" ? (
          <>
            <Button className="flex-1" onClick={onClose}>
              Not now
            </Button>
            {/* Straight from the tap: Safari asks for the permission only then. */}
            <Button
              variant="primary"
              className="flex-[2]"
              loading={busy}
              onClick={() => void change("on", turnOnWarKinds)}
            >
              Turn on notifications
            </Button>
          </>
        ) : (
          <Button className="flex-1" onClick={onClose}>
            Got it
          </Button>
        )}
      </PanelFooter>
    </Panel>
  );
}

/**
 * In Settings: the guide opens by itself the first time, where push is off. `asked` (the guide's
 * "Show me") opens it every time; where nothing is left to turn on, the tour of Settings starts
 * instead, which points at the switches.
 */
export function PushGuideOnce({ config, asked = false }: { config: PushConfig; asked?: boolean }) {
  const push = usePush(config);
  const router = useRouter();
  /** Decided once, when the browser first says it can be helped. */
  const [first, setFirst] = useState<boolean>();
  const [closed, setClosed] = useState(false);
  if (first === undefined && canBeHelped(push.status)) {
    setFirst(asked || !readDeviceFlag(SEEN_KEY));
  }
  useEffect(() => {
    if (first) setDeviceFlag(SEEN_KEY);
  }, [first]);
  const known = push.status !== undefined;
  const nothingToDo = known && !canBeHelped(push.status);
  useEffect(() => {
    if (asked && nothingToDo) router.replace(`/settings?tour=${Date.now()}`);
  }, [asked, nothingToDo, router]);

  if (!first || closed) return null;
  return <PushGuide push={push} onClose={() => setClosed(true)} />;
}
