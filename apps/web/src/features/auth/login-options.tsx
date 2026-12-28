"use client";

import { Button } from "@mcoc/ui/button";
import { Notice } from "@mcoc/ui/notice";
import { useEffect, useState } from "react";

import { authClient } from "@/lib/auth-client";
import { copyText } from "@/lib/copy-text";

import { providerIcons } from "./provider-icons";
import { providerOptions, type LoginProvider } from "./providers";
import { lineInBrowserParams, SIGN_IN_STARTED_KEY, signInErrorPath } from "./sign-in-trouble";

/** The page address without the traces of a failed attempt, to open it fresh somewhere else. */
function cleanLink(href: string): string {
  const url = new URL(href);
  url.searchParams.delete("error");
  url.searchParams.delete("provider");
  return url.toString();
}

/** One button per configured sign-in method, all alike: the mark on the left, the same words. */
export function LoginOptions({
  providers,
  next,
  failed,
}: {
  providers: LoginProvider[];
  next: string;
  /** The method of a sign-in that came back with an error, if one did. */
  failed?: { provider: LoginProvider | null } | null;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<LoginProvider | null>(null);
  const [trouble, setTrouble] = useState<LoginProvider | "unknown" | null>(
    failed ? (failed.provider ?? "unknown") : null,
  );
  const [copied, setCopied] = useState<"done" | "failed" | null>(null);

  // Coming back to this tab after a trip to another app: when nobody is signed in, the sign-in
  // did not reach this tab (typically a private window). A sign-in that did work moves on instead,
  // so the notice never shows during a good one.
  useEffect(() => {
    async function onReturn() {
      const started = sessionStorage.getItem(SIGN_IN_STARTED_KEY);
      if (!started) return;
      setPending(null);
      const { data } = await authClient.getSession();
      if (data) window.location.replace(next);
      else setTrouble(started as LoginProvider);
    }
    const onVisible = () => {
      if (document.visibilityState === "visible") void onReturn();
    };
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) void onReturn();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", onShow);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", onShow);
    };
  }, [next]);

  // The LINE advice only makes sense where LINE is offered.
  const lineTrouble = trouble === "line" && providers.includes("line");

  async function signIn(id: LoginProvider, provider: string, inBrowser = false) {
    setPending(id);
    setError(null);
    setTrouble(null);
    sessionStorage.setItem(SIGN_IN_STARTED_KEY, id);
    const result = await authClient.signIn.social({
      provider,
      callbackURL: next,
      errorCallbackURL: signInErrorPath(id, next),
      ...(inBrowser ? { additionalParams: lineInBrowserParams } : {}),
    });
    if (result.error) {
      sessionStorage.removeItem(SIGN_IN_STARTED_KEY);
      setError(result.error.message ?? "Sign-in failed. Try again.");
      setPending(null);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {trouble && (
        <Notice tone="danger" role="alert" data-sign-in-trouble className="flex flex-col gap-3">
          <p>
            {lineTrouble
              ? "Private window? Open this page in a normal tab and LINE sign-in will work."
              : "Sign-in didn't complete. If you're in a private window, open this page in a normal browser tab and try again."}
          </p>
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onClick={async () =>
              setCopied((await copyText(cleanLink(window.location.href))) ? "done" : "failed")
            }
          >
            {copied === "done"
              ? "Link copied: paste it in a normal tab"
              : copied === "failed"
                ? "Could not copy: copy the address above"
                : "Copy link"}
          </Button>
          {lineTrouble && (
            <Button
              variant="secondary"
              size="lg"
              className="relative w-full"
              disabled={pending !== null}
              onClick={() => void signIn("line", "line", true)}
            >
              <span className="absolute left-4 flex size-5 [&>svg]:size-5">
                {providerIcons.line}
              </span>
              Use LINE email and password
            </Button>
          )}
        </Notice>
      )}
      {providerOptions
        .filter((option) => providers.includes(option.id))
        .map((option) => (
          <Button
            key={option.id}
            variant="secondary"
            size="lg"
            className="relative w-full"
            loading={pending === option.id}
            disabled={pending !== null}
            onClick={() => void signIn(option.id, option.socialId)}
          >
            <span className="absolute left-4 flex size-5 [&>svg]:size-5">
              {providerIcons[option.id]}
            </span>
            Continue with {option.name}
          </Button>
        ))}
      {error && (
        <p role="alert" className="text-small text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
