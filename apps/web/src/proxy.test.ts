import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { proxy } from "./proxy";

/** The alliance the proxy tells the app about, as Next encodes the overridden request header. */
function allianceOf(path: string): string | null {
  const response = proxy(new NextRequest(`http://localhost${path}`));
  return response.headers.get("x-middleware-request-x-alliance");
}

describe("proxy", () => {
  it("names the alliance of a section address and of a bare alliance address", () => {
    expect(allianceOf("/xmnd/war")).toBe("xmnd");
    expect(allianceOf("/xmnd")).toBe("xmnd");
  });

  it("names no alliance on the app's own pages", () => {
    for (const path of ["/", "/dashboard", "/settings", "/sw.js", "/commons/champions"]) {
      expect(allianceOf(path)).toBeNull();
    }
  });
});
