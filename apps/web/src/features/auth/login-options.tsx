"use client";

import { Button } from "@mcoc/ui/button";
import { useState } from "react";

import { authClient } from "@/lib/auth-client";

import { providerIcons } from "./provider-icons";

export type LoginProvider = "google" | "discord" | "telegram" | "line";

const options: { id: LoginProvider; name: string; socialId: string }[] = [
  { id: "google", name: "Google", socialId: "google" },
  { id: "discord", name: "Discord", socialId: "discord" },
  // Telegram signs in with OpenID Connect, under the id its plugin gives that flow.
  { id: "telegram", name: "Telegram", socialId: "telegram-oidc" },
  { id: "line", name: "LINE", socialId: "line" },
];

/** One button per configured sign-in method, all alike: the mark on the left, the same words. */
export function LoginOptions({ providers, next }: { providers: LoginProvider[]; next: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<LoginProvider | null>(null);

  async function signIn(id: LoginProvider, provider: string) {
    setPending(id);
    setError(null);
    const result = await authClient.signIn.social({ provider, callbackURL: next });
    if (result.error) {
      setError(result.error.message ?? "Sign-in failed. Try again.");
      setPending(null);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {options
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
