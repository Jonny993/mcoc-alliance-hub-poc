import { personColor } from "@/features/alliance/person-color";
import { getAccess, getMyAlliances, getMyPlayers, getViewer } from "@/features/auth/access";
import { authEnabled } from "@/lib/auth";

import { SignOutButton } from "./account-card";
import { PlayerSwitcher } from "./player-switcher";
import { TestAsPlayer } from "./test-as-player";

const roleLabel = { admin: "Admin", officer: "officer", member: "player" } as const;

function initials(name: string): string {
  const letters = name.replace(/[^\p{L}\p{N} ]/gu, "").trim();
  return (letters.slice(0, 2) || "?").toUpperCase();
}

/**
 * The signed-in person with sign-out, for the desktop sidebar and Settings. Rendered on the
 * server, so it is part of the first paint and never pops in afterwards.
 */
export async function AccountSummary({ className }: { className?: string }) {
  if (!authEnabled()) return null;
  const viewer = await getViewer();
  if (!viewer.signedIn) return null;
  // A database outage must not hide sign-out.
  const access = await getAccess().catch(() => undefined);
  const playerName = access
    ? (await getMyAlliances().catch(() => [])).find((mine) => mine.id === access.allianceId)
        ?.playsAs
    : undefined;
  // An account that plays several players of this alliance chooses which one it is playing.
  const players = access ? await getMyPlayers().catch(() => []) : [];
  const name = playerName ?? viewer.name ?? "Signed in";
  // The header already names the alliance.
  const active = players.find((player) => player.active);
  // The hub admin stays admin whatever the player; the player's own role follows.
  const detail = access
    ? access.role === "admin" && active
      ? `${roleLabel.admin} · ${roleLabel[active.role]}`
      : viewer.testingAsPlayer
        ? `${roleLabel[access.role]} · test`
        : roleLabel[access.role]
    : undefined;
  return (
    <div className={`flex flex-col gap-2 ${className ?? ""}`}>
      <div className="border-line bg-surface flex min-w-0 items-center gap-3 rounded-md border p-2">
        <span
          aria-hidden
          className="bg-surface-2 border-line text-fg flex size-10 shrink-0 items-center justify-center rounded-md border text-[13px] font-semibold"
        >
          {initials(name)}
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-small text-fg truncate font-semibold">{name}</span>
          {detail && <span className="text-caption text-fg-muted truncate">{detail}</span>}
        </div>
        <SignOutButton />
      </div>
      {viewer.canTestAsPlayer && <TestAsPlayer on={viewer.testingAsPlayer} />}
      {players.length > 1 && viewer.userId && (
        <PlayerSwitcher players={players} color={personColor(viewer.userId)} />
      )}
    </div>
  );
}
