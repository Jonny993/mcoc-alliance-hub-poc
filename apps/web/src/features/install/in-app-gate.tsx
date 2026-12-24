"use client";

import { Button } from "@mcoc/ui/button";
import { Logo } from "@mcoc/ui/logo";
import { useEffect, useState, type ReactNode } from "react";

import { appLogoVariant } from "@/lib/brand";
import { copyText } from "@/lib/copy-text";

import { externalBrowserUrl, withLineParameter } from "./browser";
import { useInstallState } from "./install-store";
import { OpenInBrowser } from "./open-in-browser";

const TRIED_KEY = "mcoc-left-in-app";

/**
 * Stands before sign-in. Inside a chat app's browser it sends the person to their own browser, where
 * the sign-in is kept and the app can be installed. The address, invite included, travels along.
 */
export function InAppGate({ children }: { children: ReactNode }) {
  const state = useInstallState();
  const [stay, setStay] = useState(false);
  const inApp = state?.inApp ?? null;
  const platform = state?.platform;

  // Try to leave without a tap: LINE has a parameter for it, Android takes an intent.
  useEffect(() => {
    if (!inApp || !platform) return;
    const { href } = window.location;
    if (inApp === "line" && withLineParameter(href) !== href) {
      window.location.replace(withLineParameter(href));
      return;
    }
    const external = externalBrowserUrl(href, platform);
    if (platform === "android" && external && !sessionStorage.getItem(TRIED_KEY)) {
      sessionStorage.setItem(TRIED_KEY, "1");
      window.location.href = external;
    }
  }, [inApp, platform]);

  if (!state || !inApp || stay) {
    return (
      <>
        {children}
        {state && !inApp && !state.standalone && <CopyLinkHint />}
      </>
    );
  }
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-5 p-6 text-center">
      <Logo variant={appLogoVariant} size={56} className="self-center" />
      <h1 className="heading text-fg text-[24px] font-bold">Open in your browser</h1>
      <p className="text-body text-fg-muted">
        You are inside {inApp === "line" ? "LINE" : inApp === "telegram" ? "Telegram" : "an app"}
        &apos;s browser, which makes you sign in again and again and cannot install the app.
      </p>
      <OpenInBrowser platform={state.platform} />
      <p className="text-small text-fg-muted">
        Nothing happens? Copy the link and paste it into Safari or Chrome.
      </p>
      <Button variant="ghost" onClick={() => setStay(true)}>
        Continue here anyway
      </Button>
    </main>
  );
}

/** Some chat apps cannot be told apart from a real browser: phones always get a way out. */
function CopyLinkHint() {
  const state = useInstallState();
  const [copied, setCopied] = useState(false);
  if (!state || (state.platform !== "ios" && state.platform !== "android")) return null;
  return (
    <aside className="fixed inset-x-0 bottom-0 flex flex-col items-center gap-1 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-center">
      <span className="text-small text-fg-muted">
        Opened this from a chat app? Use your browser.
      </span>
      <Button
        variant="ghost"
        size="sm"
        onClick={async () => setCopied(await copyText(window.location.href))}
      >
        {copied ? "Link copied" : "Copy link"}
      </Button>
    </aside>
  );
}
