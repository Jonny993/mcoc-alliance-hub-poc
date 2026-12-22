import { describe, expect, it } from "vitest";

import { linkErrorMessage } from "./providers";

describe("linkErrorMessage", () => {
  it("explains the known refusals, whatever the case of the code", () => {
    expect(linkErrorMessage("account_already_linked_to_different_user")).toContain("own profile");
    expect(linkErrorMessage("SESSION_NOT_FRESH")).toContain("sign in again");
  });

  it("has a plain message for the rest", () => {
    expect(linkErrorMessage("boom")).toBe("That did not work. Try again.");
  });
});
