import { describe, expect, it } from "vitest";

import {
  isHubAdminEmail,
  mayDemote,
  mayDeleteRoster,
  mayEditRoster,
  mayManage,
  mayPlan,
  pickMembership,
  playerCookieName,
} from "./access-rules";

describe("isHubAdminEmail", () => {
  const user = { email: "Admin@Example.com", emailVerified: true };

  it("matches the list ignoring case and spaces", () => {
    expect(isHubAdminEmail(user, "other@example.com, admin@example.com ")).toBe(true);
  });

  it("refuses unverified emails, other emails and an empty list", () => {
    expect(isHubAdminEmail({ ...user, emailVerified: false }, "admin@example.com")).toBe(false);
    expect(isHubAdminEmail(user, "other@example.com")).toBe(false);
    expect(isHubAdminEmail(user, undefined)).toBe(false);
    expect(isHubAdminEmail({ email: "", emailVerified: true }, ",")).toBe(false);
  });
});

describe("roles", () => {
  it("lets officers and the admin plan", () => {
    expect([mayPlan("admin"), mayPlan("officer"), mayPlan("member"), mayPlan(undefined)]).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });

  it("lets members edit only their own roster", () => {
    expect(mayEditRoster({ role: "member", memberId: 3 }, 3)).toBe(true);
    expect(mayEditRoster({ role: "member", memberId: 3 }, 4)).toBe(false);
    expect(mayEditRoster({ role: "officer", memberId: 3 }, 4)).toBe(true);
    expect(mayEditRoster({ role: "admin", memberId: null }, 4)).toBe(true);
  });
});

describe("managing an alliance", () => {
  const officer = { hubAdmin: false, userId: "me" };
  const other = { role: "officer" as const, userId: "them", officerAppointedBy: "boss" };

  it("is for the hub admin and for the officers of that alliance", () => {
    const memberships = [{ allianceId: 1, memberId: 1, role: "officer" as const }];
    expect(mayManage({ hubAdmin: false, memberships }, 1)).toBe(true);
    expect(mayManage({ hubAdmin: false, memberships }, 2)).toBe(false);
    expect(mayManage({ hubAdmin: true, memberships: [] }, 2)).toBe(true);
  });

  it("lets officers demote only the officers they appointed, and never themselves", () => {
    expect(mayDemote(officer, other)).toBe(false);
    expect(mayDemote(officer, { ...other, officerAppointedBy: null })).toBe(false);
    expect(mayDemote(officer, { ...other, officerAppointedBy: "me" })).toBe(true);
    expect(mayDemote(officer, { ...other, userId: "me", officerAppointedBy: "me" })).toBe(false);
    expect(mayDemote(officer, { ...other, role: "member" })).toBe(true);
    expect(mayDemote({ hubAdmin: true, userId: "boss" }, other)).toBe(true);
  });
});

describe("mayDeleteRoster", () => {
  it("is for officers and the hub admin only", () => {
    expect([
      mayDeleteRoster("admin"),
      mayDeleteRoster("officer"),
      mayDeleteRoster("member"),
      mayDeleteRoster(undefined),
    ]).toEqual([true, true, false, false]);
  });
});

describe("pickMembership", () => {
  const rows = [
    { allianceId: 1, memberId: 10, role: "member" as const },
    { allianceId: 1, memberId: 11, role: "officer" as const },
    { allianceId: 2, memberId: 20, role: "member" as const },
  ];

  it("plays as the player remembered on this device", () => {
    expect(pickMembership(rows, 1, 10)?.memberId).toBe(10);
  });

  it("falls back to the highest role when nothing is remembered", () => {
    expect(pickMembership(rows, 1)?.memberId).toBe(11);
  });

  it("ignores a remembered player of another alliance or one that is gone", () => {
    expect(pickMembership(rows, 2, 10)?.memberId).toBe(20);
    expect(pickMembership(rows, 1, 99)?.memberId).toBe(11);
  });

  it("finds nobody where the account plays none", () => {
    expect(pickMembership(rows, 3, 10)).toBeUndefined();
  });

  it("names one cookie per alliance", () => {
    expect(playerCookieName(1)).not.toBe(playerCookieName(2));
  });
});
