"use client";

import { Button } from "@mcoc/ui/button";
import { SwitchRow } from "@mcoc/ui/switch";
import { Bell, Send } from "lucide-react";
import { useEffect, useState } from "react";

import { testPush } from "./actions";
import {
  deviceEndpoint,
  readPushStatus,
  turnOff,
  turnOn,
  type PushConfig,
  type PushStatus,
} from "./push-client";

/** Sent after a change here: the switch, the guide and the notice then read the device again. */
const PUSH_CHANGE_EVENT = "mcoc-push-change";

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
    window.addEventListener(PUSH_CHANGE_EVENT, read);
    return () => {
      left = true;
      document.removeEventListener("visibilitychange", read);
      window.removeEventListener(PUSH_CHANGE_EVENT, read);
    };
  }, [publicKey, userId, sessionKey]);

  /** `then` is more to save once it is on; false from it counts as not turned on. */
  const change = async (to: "on" | "off", then?: () => Promise<boolean>) => {
    setBusy(true);
    setFailed(false);
    try {
      const result = to === "on" ? await turnOn(config) : (await turnOff(), "off" as const);
      if (result === "failed" || (result === "on" && then && !(await then()))) setFailed(true);
      else {
        setStatus(result);
        window.dispatchEvent(new Event(PUSH_CHANGE_EVENT));
      }
    } catch {
      setFailed(true);
    }
    setBusy(false);
  };
  return { status, busy, failed, change };
}

const texts: Record<PushStatus, string> = {
  unconfigured: "Not available here yet. They are in the list under the bell.",
  "needs-install": "On iPhone and iPad only in the installed app: open it from the Home Screen.",
  insecure: "Not on this address: it starts with http, and they need https.",
  unsupported: "This browser cannot receive them. They are in the list under the bell.",
  blocked: "Blocked. Allow them in the settings of your phone or browser.",
  off: "Receive them here even when the app is closed.",
  on: "It receives them even when the app is closed.",
};

const testTexts = {
  sent: "Test sent. It arrives in a few seconds.",
  gone: "It was no longer registered. Turn it on again.",
  failed: "The test could not be sent. Try again.",
};

/** Push on this device, in Settings: a switch like the ones of the kinds. */
export function PushDevice({ config }: { config: PushConfig }) {
  const { status, busy, failed, change } = usePush(config);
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

  const text = !status
    ? "Checking this device…"
    : failed
      ? "It did not work on this device. Try again in a moment."
      : tested
        ? testTexts[tested]
        : texts[status];
  return (
    <SwitchRow
      title="This device"
      // Every text takes two lines on a phone: the room is there while the browser answers.
      description={
        <span role="status" className="block min-h-[2lh] md:min-h-0">
          {text}
        </span>
      }
      action={
        status === "on" && (
          <Button
            size="icon"
            aria-label="Send a test"
            title="Send a test"
            loading={testing}
            onClick={() => void test()}
          >
            <Send aria-hidden />
          </Button>
        )
      }
      checked={status === "on"}
      disabled={busy || testing || (status !== "on" && status !== "off")}
      // Straight from the tap: Safari asks for the permission only then.
      onCheckedChange={(on) => {
        setTested(undefined);
        void change(on ? "on" : "off");
      }}
    />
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
