"use client";

import { Button } from "@mcoc/ui/button";
import { LogIn, LogOut } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { authClient } from "@/lib/auth-client";

/** Who is signed in, with sign-out; a sign-in link otherwise. Shown only when sign-in is set up. */
export function UserMenu() {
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
      <span className="text-small text-fg max-w-32 truncate">{session.user.name}</span>
      <Button
        size="icon"
        aria-label="Sign out"
        onClick={async () => {
          await authClient.signOut();
          router.refresh();
        }}
      >
        <LogOut aria-hidden />
      </Button>
    </div>
  );
}
