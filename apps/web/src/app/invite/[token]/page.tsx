import { allianceInvites, allianceMembers, alliances } from "@mcoc/db/schema";
import { Logo } from "@mcoc/ui/logo";
import { and, eq, isNull } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";

import { isDisabledIn } from "@/features/alliance/disable";
import { AcceptInviteButton } from "@/features/auth/accept-invite-button";
import { hashInviteToken, inviteStatus, isInviteTokenShape } from "@/features/auth/invite-token";
import { getSessionUser } from "@/features/auth/session";
import { InAppGate } from "@/features/install/in-app-gate";
import { appLogoVariant } from "@/lib/brand";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Join an alliance", robots: { index: false } };
export const dynamic = "force-dynamic";

async function findInvite(token: string) {
  if (!isInviteTokenShape(token)) return null;
  const [row] = await db()
    .select({
      allianceId: alliances.id,
      allianceName: alliances.name,
      allianceTag: alliances.tag,
      expiresAt: allianceInvites.expiresAt,
      revokedAt: allianceInvites.revokedAt,
      memberName: allianceMembers.inGameName,
      memberUserId: allianceMembers.userId,
    })
    .from(allianceInvites)
    .innerJoin(alliances, eq(alliances.id, allianceInvites.allianceId))
    .leftJoin(allianceMembers, eq(allianceMembers.id, allianceInvites.memberId))
    // The links of a deleted alliance are like links that never existed.
    .where(and(eq(allianceInvites.tokenHash, hashInviteToken(token)), isNull(alliances.archivedAt)))
    .limit(1);
  return row ?? null;
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <InAppGate>
      <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-5 p-6">
        {children}
      </main>
    </InAppGate>
  );
}

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const invite = await findInvite(token);
  const status = invite ? inviteStatus(invite) : null;
  const user = await getSessionUser();

  // Said before anything else about the link: another one would not work either.
  if (invite && user && (await isDisabledIn(invite.allianceId, user.id))) {
    return (
      <Shell>
        <h1 className="heading text-fg text-[24px] font-bold">You cannot rejoin yet</h1>
        <p className="text-body text-fg-muted">
          You were removed from [{invite.allianceTag}] {invite.allianceName}, so an invite cannot
          bring you back. Only the hub admin can let you back in: wait for them to do it.
        </p>
      </Shell>
    );
  }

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

  // The link of one player works once.
  if (invite.memberUserId && invite.memberUserId !== user?.id) {
    return (
      <Shell>
        <h1 className="heading text-fg text-[24px] font-bold">Invite already used</h1>
        <p className="text-body text-fg-muted">
          This link was for {invite.memberName} and has already been accepted. Ask the alliance
          admin if that was not you.
        </p>
      </Shell>
    );
  }
  return (
    <Shell>
      <div className="flex flex-col items-center gap-3 text-center">
        <Logo variant={appLogoVariant} size={56} />
        <p className="text-body text-fg-muted">
          Welcome! You have been invited to join an alliance on MCOC Alliance HUB.
        </p>
        <h1 className="heading text-fg text-[24px] font-bold break-words">
          Join [{invite.allianceTag}] {invite.allianceName}
        </h1>
        {invite.memberName && (
          <p className="text-body text-fg-muted">
            You will join as <strong className="text-fg">{invite.memberName}</strong>.
          </p>
        )}
      </div>
      {user ? (
        <>
          <p className="text-body text-fg-muted text-center">
            You are signed in as <strong className="text-fg">{user.name}</strong>. Join the alliance
            with this account.
          </p>
          <AcceptInviteButton token={token} />
        </>
      ) : (
        <>
          <p className="text-body text-fg-muted text-center">Sign in to join the alliance.</p>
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
