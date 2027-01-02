"use client";

import { Button } from "@mcoc/ui/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@mcoc/ui/dialog";
import { Link2, Unlink } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { authClient } from "@/lib/auth-client";

import { providerIcons } from "./provider-icons";
import {
  linkErrorMessage,
  providerOptions,
  type LoginProvider,
  type ProviderOption,
} from "./providers";

/** The ways this profile can sign in: connect another one, or disconnect all but the last. */
export function SignInMethods({
  providers,
  accounts,
  error: initialError,
}: {
  providers: LoginProvider[];
  accounts: { id: string; providerId: string }[];
  /** The code Better Auth brought back after a refused connection. */
  error?: string | undefined;
}) {
  const router = useRouter();
  const [error, setError] = useState(initialError && linkErrorMessage(initialError));
  const [pending, setPending] = useState<LoginProvider | null>(null);
  const [leaving, setLeaving] = useState<{ option: ProviderOption; accountId: string } | null>(
    null,
  );

  async function connect(option: ProviderOption) {
    setPending(option.id);
    setError(undefined);
    const result = await authClient.linkSocial({
      provider: option.socialId,
      callbackURL: "/settings",
      errorCallbackURL: "/settings",
    });
    if (result.error) {
      setError(linkErrorMessage(result.error.code ?? ""));
      setPending(null);
    }
  }

  async function disconnect({ option, accountId }: { option: ProviderOption; accountId: string }) {
    setPending(option.id);
    setError(undefined);
    const result = await authClient.unlinkAccount({ accountId });
    if (result.error) setError(linkErrorMessage(result.error.code ?? ""));
    setPending(null);
    setLeaving(null);
    router.refresh();
  }

  return (
    <section
      aria-label="Sign-in methods"
      className="rounded-card border-line bg-surface overflow-hidden border"
    >
      <div className="flex flex-col gap-1 px-4 py-3">
        <h2 className="heading text-fg text-card-heading font-bold">Sign-in methods</h2>
        <p className="text-small text-fg-muted">
          Connect the others you use: each of them then opens this same profile.
        </p>
        {error && (
          <p role="alert" className="text-small text-danger">
            {error}
          </p>
        )}
      </div>
      <ul>
        {providerOptions
          .filter((option) => providers.includes(option.id))
          .map((option) => {
            const account = accounts.find((entry) => entry.providerId === option.socialId);
            return (
              <li
                key={option.id}
                className="border-line flex items-center gap-3 border-t px-4 py-2"
              >
                <span className="flex size-5 [&>svg]:size-5">{providerIcons[option.id]}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-body-strong text-fg">{option.name}</p>
                  <p className="text-caption text-fg-muted">
                    {account ? "Connected" : "Not connected"}
                  </p>
                </div>
                {account ? (
                  <Button
                    size="icon"
                    aria-label={`Disconnect ${option.name}`}
                    title={`Disconnect ${option.name}`}
                    disabled={accounts.length < 2 || pending !== null}
                    onClick={() => setLeaving({ option, accountId: account.id })}
                  >
                    <Unlink aria-hidden />
                  </Button>
                ) : (
                  <Button
                    size="icon"
                    aria-label={`Connect ${option.name}`}
                    title={`Connect ${option.name}`}
                    loading={pending === option.id}
                    disabled={pending !== null}
                    onClick={() => void connect(option)}
                  >
                    {pending === option.id ? null : <Link2 aria-hidden />}
                  </Button>
                )}
              </li>
            );
          })}
      </ul>
      <Dialog open={leaving !== null} onOpenChange={(open) => !open && setLeaving(null)}>
        <DialogContent className="md:w-[min(92vw,480px)]">
          <>
            <DialogHeader>
              <DialogTitle>Disconnect {leaving?.option.name}?</DialogTitle>
            </DialogHeader>
            <DialogBody>
              <DialogDescription>
                It no longer opens this profile. You can connect it again later.
              </DialogDescription>
            </DialogBody>
            <DialogFooter>
              <Button
                variant="danger"
                loading={pending !== null}
                onClick={() => leaving && void disconnect(leaving)}
              >
                Disconnect
              </Button>
              <DialogClose asChild>
                <Button>Cancel</Button>
              </DialogClose>
            </DialogFooter>
          </>
        </DialogContent>
      </Dialog>
    </section>
  );
}
