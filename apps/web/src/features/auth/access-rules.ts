/** What someone may do in the alliance they are looking at. `admin` is the admin of the hub. */
export type AccessRole = "admin" | "officer" | "member";

export interface Membership {
  allianceId: number;
  memberId: number;
  role: "officer" | "member";
}

/** Whether the verified email of an account is in the `HUB_ADMIN_EMAILS` list. */
export function isHubAdminEmail(
  user: { email: string; emailVerified: boolean },
  list: string | undefined,
): boolean {
  if (!user.emailVerified) return false;
  const email = user.email.trim().toLowerCase();
  return (list ?? "")
    .split(",")
    .some((entry) => entry.trim() !== "" && entry.trim().toLowerCase() === email);
}

/**
 * The hub admin manages every alliance, an officer the one they are an officer of: players,
 * invites, accounts and name. Creating and deleting an alliance stays with the hub admin.
 */
export function mayManage(
  viewer: { hubAdmin: boolean; memberships: Membership[] },
  allianceId: number,
): boolean {
  return (
    viewer.hubAdmin ||
    viewer.memberships.some((row) => row.allianceId === allianceId && row.role === "officer")
  );
}

/**
 * Whether the viewer may take away the rights of a player: demote, remove, unlink or remove the
 * account. Officers cannot do it to themselves, nor to an officer somebody else appointed.
 */
export function mayDemote(
  viewer: { userId: string | null; hubAdmin: boolean },
  member: { role: "officer" | "member"; userId: string | null; officerAppointedBy: string | null },
): boolean {
  if (viewer.hubAdmin || member.role !== "officer") return true;
  if (viewer.userId === null || member.userId === viewer.userId) return false;
  return member.officerAppointedBy === viewer.userId;
}

/** Officers and the hub admin plan the defense and the war. */
export function mayPlan(role: AccessRole | undefined): boolean {
  return role === "admin" || role === "officer";
}

/** Deleting a whole roster is for officers and the hub admin, never for the member themselves. */
export function mayDeleteRoster(role: AccessRole | undefined): boolean {
  return mayPlan(role);
}

/** Members edit their own roster; officers and the hub admin edit every roster of the alliance. */
export function mayEditRoster(
  access: { role: AccessRole; memberId: number | null },
  memberId: number,
): boolean {
  return mayPlan(access.role) || access.memberId === memberId;
}
