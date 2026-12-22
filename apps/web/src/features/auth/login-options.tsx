"use client";

import { Button } from "@mcoc/ui/button";
import { useEffect, useState } from "react";

import { authClient } from "@/lib/auth-client";

export type LoginProvider = "discord" | "google" | "telegram" | "line";

type SocialProvider = Exclude<LoginProvider, "telegram">;

const labels: Record<SocialProvider, string> = {
  google: "Continue with Google",
  discord: "Continue with Discord",
  line: "Continue with LINE",
};

function TelegramButton({ next }: { next: string }) {
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let widget: { destroy: () => void } | undefined;
    let cancelled = false;
    void authClient
      .initTelegramWidget("telegram-login", { size: "large" }, async (data) => {
        const result = await authClient.signInWithTelegram(data);
        if (result.error) {
          setError(result.error.message ?? "Telegram sign-in failed.");
          return;
        }
        window.location.assign(next);
      })
      .then((created) => {
        if (cancelled) created.destroy();
        else widget = created;
      });
    return () => {
      cancelled = true;
      widget?.destroy();
    };
  }, [next]);
  return (
    <div className="flex flex-col items-start gap-2">
      <div id="telegram-login" />
      {error && (
        <p role="alert" className="text-small text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** One button per configured sign-in method. */
export function LoginOptions({ providers, next }: { providers: LoginProvider[]; next: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function social(provider: SocialProvider) {
    setPending(true);
    setError(null);
    const result = await authClient.signIn.social({ provider, callbackURL: next });
    if (result.error) {
      setError(result.error.message ?? "Sign-in failed. Try again.");
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {(["google", "discord", "line"] as const)
        .filter((provider) => providers.includes(provider))
        .map((provider) => (
          <Button
            key={provider}
            variant="secondary"
            disabled={pending}
            onClick={() => void social(provider)}
          >
            {labels[provider]}
          </Button>
        ))}
      {providers.includes("telegram") && <TelegramButton next={next} />}
      {error && (
        <p role="alert" className="text-small text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
