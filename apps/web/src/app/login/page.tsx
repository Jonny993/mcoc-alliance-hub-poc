import type { Metadata } from "next";

import { LoginOptions } from "@/features/auth/login-options";
import { enabledProviders } from "@/lib/auth";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const next = safeNext((await searchParams).next);
  const providers = enabledProviders();
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-5 p-6">
      <div className="flex flex-col gap-1">
        <h1 className="heading text-fg text-[24px] font-bold">Sign in</h1>
        <p className="text-body text-fg-muted">
          Use Discord, Google or Telegram. To join an alliance you also need an invite link from its
          admin.
        </p>
      </div>
      {providers.length > 0 ? (
        <LoginOptions providers={providers} next={next} />
      ) : (
        <p className="rounded-card border-line bg-surface text-small text-fg-muted border p-3">
          Sign-in is not set up on this deployment yet.
        </p>
      )}
    </main>
  );
}
