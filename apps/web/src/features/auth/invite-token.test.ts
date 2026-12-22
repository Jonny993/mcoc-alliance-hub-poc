import { describe, expect, it } from "vitest";

import {
  createInviteToken,
  hashInviteToken,
  inviteExpiry,
  inviteStatus,
  isInviteTokenShape,
} from "./invite-token";

describe("invite tokens", () => {
  it("creates unique URL-safe tokens that pass the shape check", () => {
    const first = createInviteToken();
    expect(first).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(isInviteTokenShape(first)).toBe(true);
    expect(createInviteToken()).not.toBe(first);
  });

  it("rejects tokens of the wrong shape", () => {
    for (const value of ["", "short", `${"a".repeat(43)}!`, "a".repeat(44)]) {
      expect(isInviteTokenShape(value)).toBe(false);
    }
  });

  it("hashes deterministically without keeping the token", () => {
    const token = createInviteToken();
    expect(hashInviteToken(token)).toBe(hashInviteToken(token));
    expect(hashInviteToken(token)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashInviteToken(token)).not.toContain(token);
  });
});

describe("invite status", () => {
  const now = new Date("2026-12-18T12:00:00Z");

  it("is valid until it expires", () => {
    expect(inviteStatus({ expiresAt: inviteExpiry(7, now), revokedAt: null }, now)).toBe("valid");
    expect(inviteStatus({ expiresAt: now, revokedAt: null }, now)).toBe("expired");
  });

  it("is revoked once revoked, even before it expires", () => {
    expect(inviteStatus({ expiresAt: inviteExpiry(7, now), revokedAt: now }, now)).toBe("revoked");
  });
});
