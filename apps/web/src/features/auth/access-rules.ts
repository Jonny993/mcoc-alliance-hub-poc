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

/** Officers and the hub admin plan the defense and the war. */
export function mayPlan(role: AccessRole | undefined): boolean {
  return role === "admin" || role === "officer";
}

/** Members edit their own roster; officers and the hub admin edit every roster of the alliance. */
export function mayEditRoster(
  access: { role: AccessRole; memberId: number | null },
  memberId: number,
): boolean {
  return mayPlan(access.role) || access.memberId === memberId;
}
