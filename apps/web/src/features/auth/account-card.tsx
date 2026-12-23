"use client";

import { Button } from "@mcoc/ui/button";
import { LogIn, LogOut } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { authClient } from "@/lib/auth-client";

function initials(name: string): string {
  const letters = name.replace(/[^\p{L}\p{N} ]/gu, "").trim();
  return (letters.slice(0, 2) || "?").toUpperCase();
}

/**
 * Who is signed in, with sign-out; a sign-in link otherwise. Shown only when sign-in is set up.
 * A player is called by their in-game name, not by the name of the account.
 * - `card`: avatar, name, role and alliance, sign-out (sidebar, settings).
 * - `compact`: avatar and sign-out stacked (tablet rail).
 */
export function AccountCard({
  playerName,
  detail,
  variant = "card",
  className,
}: {
  playerName?: string | undefined;
  /** Role and alliance, e.g. "player · [ZA] Zanarkand Abes". */
  detail?: string | undefined;
  variant?: "card" | "compact";
  className?: string | undefined;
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
  const name = playerName ?? session.user.name;
  const signOut = (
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
  );
  const avatar = (
    <span
      aria-hidden
      className="bg-surface-2 border-line text-fg flex size-10 shrink-0 items-center justify-center rounded-md border text-[13px] font-semibold"
    >
      {initials(name)}
    </span>
  );
  if (variant === "compact") {
    return (
      <div className={`flex flex-col items-center gap-2 ${className ?? ""}`}>
        <span title={name}>{avatar}</span>
        {signOut}
      </div>
    );
  }
  return (
    <div
      className={`border-line bg-surface flex min-w-0 items-center gap-3 rounded-md border p-2 ${className ?? ""}`}
    >
      {avatar}
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-small text-fg truncate font-semibold">{name}</span>
        {detail && <span className="text-caption text-fg-muted truncate">{detail}</span>}
      </div>
      {signOut}
    </div>
  );
}
