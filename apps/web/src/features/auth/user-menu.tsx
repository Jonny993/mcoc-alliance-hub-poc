"use client";

import { Button } from "@mcoc/ui/button";
import { cn } from "@mcoc/ui/lib/cn";
import { LogIn, LogOut } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { leaveDevice } from "@/features/notifications/push-client";
import { authClient } from "@/lib/auth-client";

/**
 * Who is signed in, with sign-out; a sign-in link otherwise. Shown only when sign-in is set up.
 * A player is called by their in-game name, not by the name of the account.
 */
export function UserMenu({
  playerName,
  greeted = false,
}: {
  playerName?: string | undefined;
  /** The page already greets the person by name: phones leave it out here. */
  greeted?: boolean;
}) {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  if (isPending) return null;
  if (!session) {
    return (
      <Link
        href="/login"
        className="text-small text-fg hover:text-accent-ink inline-flex items-center gap-1.5"
      >
        <LogIn aria-hidden className="size-4" /> Sign in
      </Link>
    );
  }
  return (
    <div className="flex min-w-0 items-center gap-2">
      <span
        className={cn(
          "text-small text-fg max-w-24 truncate md:max-w-32",
          greeted && "max-md:hidden",
        )}
      >
        {playerName ?? session.user.name}
      </span>
      <Button
        size="icon"
        aria-label="Sign out"
        onClick={async () => {
          await leaveDevice();
          await authClient.signOut();
          router.refresh();
        }}
      >
        <LogOut aria-hidden />
      </Button>
    </div>
  );
}
