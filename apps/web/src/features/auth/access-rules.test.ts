import { describe, expect, it } from "vitest";

import { isHubAdminEmail, mayEditRoster, mayPlan } from "./access-rules";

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
