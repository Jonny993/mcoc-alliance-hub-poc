import type { Metadata } from "next";

import { LoginOptions } from "@/features/auth/login-options";
import { InAppGate } from "@/features/install/in-app-gate";
import { failedProvider } from "@/features/auth/sign-in-trouble";
import { enabledProviders } from "@/lib/auth";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const next = safeNext(query.next);
  // Better Auth sends a sign-in that came back wrong here with `error`; `provider` says which.
  const failed = query.error ? { provider: failedProvider(query.provider) } : null;
  const providers = enabledProviders();
  return (
    <InAppGate>
      <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-5 p-6 pb-32">
        <div className="flex flex-col gap-1">
          <h1 className="heading text-fg text-[24px] font-bold">Sign in</h1>
          <p className="text-body text-fg-muted">
            Choose how to sign in. To join an alliance you also need an invite link from one of its
            officers.
          </p>
        </div>
        {providers.length > 0 ? (
          <div className="flex flex-col gap-3">
            <LoginOptions providers={providers} next={next} failed={failed} />
            <p className="text-small text-fg-muted text-center">
              Already signed in before? Use the same one. You can connect the others later in
              Settings.
            </p>
          </div>
        ) : (
          <p className="rounded-card border-line bg-surface text-small text-fg-muted border p-3">
            Sign-in is not set up on this deployment yet.
          </p>
        )}
      </main>
    </InAppGate>
  );
}
