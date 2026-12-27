"use client";

import { Button } from "@mcoc/ui/button";
import { cn } from "@mcoc/ui/lib/cn";
import { Bell, BellOff, Download, Send } from "lucide-react";
import { useEffect, useState } from "react";

import { InstallSheet } from "@/features/install/install-sheet";
import { useInstallState } from "@/features/install/install-store";

import { testPush } from "./actions";
import {
  deviceEndpoint,
  readPushStatus,
  turnOff,
  turnOn,
  type PushConfig,
  type PushStatus,
} from "./push-client";

/** What this device can do about push, and a button to change it. */
export function usePush(config: PushConfig) {
  const { publicKey, userId, sessionKey } = config;
  /** Undefined until the browser answers. */
  const [status, setStatus] = useState<PushStatus>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let left = false;
    const read = () =>
      readPushStatus({ publicKey, userId, sessionKey }).then(
        (next) => !left && setStatus(next),
        () => !left && setStatus("unsupported"),
      );
    void read();
    // Back from the settings of the phone, where the permission can change.
    document.addEventListener("visibilitychange", read);
    return () => {
      left = true;
      document.removeEventListener("visibilitychange", read);
    };
  }, [publicKey, userId, sessionKey]);

  const change = async (to: "on" | "off") => {
    setBusy(true);
    setFailed(false);
    try {
      const result = to === "on" ? await turnOn(config) : (await turnOff(), "off" as const);
      if (result === "failed") setFailed(true);
      else setStatus(result);
    } catch {
      setFailed(true);
    }
    setBusy(false);
  };
  return { status, busy, failed, change };
}

const texts: Record<PushStatus, string> = {
  unconfigured: "Not available here yet. New notifications are in the list under the bell.",
  "needs-install":
    "On iPhone and iPad they arrive only in the app installed on the Home Screen. Install it, open it from there and turn them on here.",
  unsupported: "This browser cannot receive them. Everything is in the list under the bell.",
  blocked:
    "They are blocked for this app. Allow them in the notification settings of your device or browser, then come back here.",
  off: "Get them on this device even when the app is closed.",
  on: "This device receives them, even when the app is closed.",
};

const testTexts = {
  sent: "Sent. It arrives in a few seconds.",
  gone: "This device was no longer registered. Turn them on again.",
  failed: "The test could not be sent. Try again.",
};

/** Push on this device, in Settings. */
export function PushDevice({ config }: { config: PushConfig }) {
  const { status, busy, failed, change } = usePush(config);
  const install = useInstallState();
  const [installing, setInstalling] = useState(false);
  const [testing, setTesting] = useState(false);
  const [tested, setTested] = useState<keyof typeof testTexts>();

  const test = async () => {
    setTesting(true);
    const endpoint = await deviceEndpoint().catch(() => undefined);
    const result = endpoint ? await testPush(endpoint).catch(() => "failed" as const) : "gone";
    setTested(result);
    if (result === "gone") await change("off");
    setTesting(false);
  };

  return (
    // The room of two lines and a button is there from the start: nothing moves when it answers.
    <div className={cn("flex flex-col gap-3", config.publicKey && "min-h-[108px] md:min-h-[70px]")}>
      <p className="text-small text-fg-muted">
        {status === undefined
          ? "Checking this device…"
          : tested && (status === "on" || tested === "gone")
            ? testTexts[tested]
            : texts[status]}
      </p>
      {status === "off" && (
        <Button
          variant="primary"
          className="self-start"
          loading={busy}
          onClick={() => {
            setTested(undefined);
            void change("on");
          }}
        >
          <Bell aria-hidden /> Turn on
        </Button>
      )}
      {status === "on" && (
        <div className="flex flex-wrap gap-2">
          <Button loading={testing} onClick={() => void test()}>
            <Send aria-hidden /> Send a test
          </Button>
          <Button
            loading={busy}
            onClick={() => {
              setTested(undefined);
              void change("off");
            }}
          >
            <BellOff aria-hidden /> Turn off
          </Button>
        </div>
      )}
      {status === "needs-install" && install && (
        <>
          <Button className="self-start" onClick={() => setInstalling(true)}>
            <Download aria-hidden /> How to install
          </Button>
          <InstallSheet state={install} open={installing} onOpenChange={setInstalling} />
        </>
      )}
      {failed && (
        <p role="alert" className="text-small text-danger">
          It did not work on this device. Try again in a moment.
        </p>
      )}
    </div>
  );
}

/**
 * For somebody on the waiting page: a push when they are linked. Its room is kept, and it stays
 * empty where push is not possible: the app is offered for installing only once they are in.
 */
export function TellMeWhenIn({ config }: { config: PushConfig }) {
  const { status, busy, failed, change } = usePush(config);
  return (
    <div className="flex min-h-10 flex-col items-center justify-center">
      {status === "off" && (
        <Button loading={busy} onClick={() => void change("on")}>
          <Bell aria-hidden /> {failed ? "Try again" : "Tell me when I am in"}
        </Button>
      )}
      {status === "on" && (
        <p className="text-small text-fg-muted">You get a notification when you are in.</p>
      )}
    </div>
  );
}
