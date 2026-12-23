import { createHash, randomBytes } from "node:crypto";

/** How long an invite link can be valid for, in days. */
export const inviteLifetimesInDays = [1, 7, 30] as const;
export const DEFAULT_INVITE_DAYS = 7;

/** A new random token (256 bits, URL safe). It goes in the link and is never stored. */
export function createInviteToken(): string {
  return randomBytes(32).toString("base64url");
}

/** What the database keeps of a token: a SHA-256 hash, so a leaked table cannot be used to join. */
export function hashInviteToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Plausible token shape, checked before touching the database. */
export function isInviteTokenShape(token: string): boolean {
  return /^[A-Za-z0-9_-]{43}$/.test(token);
}

export function inviteExpiry(days: number, now = new Date()): Date {
  return new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
}

export type InviteStatus = "valid" | "expired" | "revoked";

export function inviteStatus(
  invite: { expiresAt: Date; revokedAt: Date | null },
  now = new Date(),
): InviteStatus {
  if (invite.revokedAt) return "revoked";
  return invite.expiresAt.getTime() <= now.getTime() ? "expired" : "valid";
}
