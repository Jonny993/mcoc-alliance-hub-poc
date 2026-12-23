import { getAllianceName } from "@/features/alliance/queries";
import { getAccess, getMyAlliances } from "@/features/auth/access";
import { authEnabled } from "@/lib/auth";

import { AccountCard } from "./account-card";

const roleLabel = { admin: "hub admin", officer: "officer", member: "player" } as const;

/** The signed-in person with sign-out, for the sidebar, the tablet rail and Settings. */
export async function AccountSummary({
  variant,
  className,
}: {
  variant?: "card" | "compact";
  className?: string;
}) {
  if (!authEnabled()) return null;
  // A database outage must not hide sign-out.
  const access = await getAccess().catch(() => undefined);
  const playerName = access
    ? (await getMyAlliances().catch(() => [])).find((mine) => mine.id === access.allianceId)
        ?.playsAs
    : undefined;
  const allianceName = access ? await getAllianceName().catch(() => undefined) : undefined;
  const detail = access
    ? [roleLabel[access.role], allianceName].filter(Boolean).join(" · ")
    : undefined;
  return (
    <AccountCard
      playerName={playerName ?? undefined}
      detail={detail}
      variant={variant ?? "card"}
      className={className}
    />
  );
}
