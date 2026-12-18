import { allianceInvites, alliances } from "@mcoc/db/schema";
import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";

import { AcceptInviteButton } from "@/features/auth/accept-invite-button";
import { hashInviteToken, inviteStatus, isInviteTokenShape } from "@/features/auth/invite-token";
import { getSessionUser } from "@/features/auth/session";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Join an alliance", robots: { index: false } };
export const dynamic = "force-dynamic";

async function findInvite(token: string) {
  if (!isInviteTokenShape(token)) return null;
  const [row] = await db()
    .select({
      allianceName: alliances.name,
      expiresAt: allianceInvites.expiresAt,
      revokedAt: allianceInvites.revokedAt,
    })
    .from(allianceInvites)
    .innerJoin(alliances, eq(alliances.id, allianceInvites.allianceId))
    .where(eq(allianceInvites.tokenHash, hashInviteToken(token)))
    .limit(1);
  return row ?? null;
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-5 p-6">
      {children}
    </main>
  );
}

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const invite = await findInvite(token);
  const status = invite ? inviteStatus(invite) : null;

  if (!invite || status !== "valid") {
    return (
      <Shell>
        <h1 className="heading text-fg text-[24px] font-bold">Invite not valid</h1>
        <p className="text-body text-fg-muted">
          {status === "expired"
            ? "This invite link has expired."
            : status === "revoked"
              ? "This invite link has been revoked."
              : "This invite link is not valid."}{" "}
          Ask the alliance admin for a new one.
        </p>
      </Shell>
    );
  }

  const user = await getSessionUser();
  return (
    <Shell>
      <h1 className="heading text-fg text-[24px] font-bold">Join {invite.allianceName}</h1>
      {user ? (
        <>
          <p className="text-body text-fg-muted">
            You are signed in as <strong className="text-fg">{user.name}</strong>. Join the alliance
            with this account.
          </p>
          <AcceptInviteButton token={token} />
        </>
      ) : (
        <>
          <p className="text-body text-fg-muted">Sign in to join the alliance.</p>
          <Link
            href={`/login?next=${encodeURIComponent(`/invite/${token}`)}`}
            className="bg-accent text-on-accent min-h-touch-target inline-flex items-center justify-center rounded-md px-4 text-[13px] font-semibold"
          >
            Sign in
          </Link>
        </>
      )}
    </Shell>
  );
}
