import { describe, expect, it } from "vitest";

import { deviceOf } from "./device";

describe("deviceOf", () => {
  it("tells phones, tablets and computers apart", () => {
    expect(
      deviceOf("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit Mobile/15E148"),
    ).toBe("phone");
    expect(deviceOf("Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/120 Mobile Safari")).toBe(
      "phone",
    );
    expect(
      deviceOf("Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit Mobile/15E148"),
    ).toBe("tablet");
    expect(deviceOf("Mozilla/5.0 (Linux; Android 14; SM-X900) Chrome/120 Safari")).toBe("tablet");
    expect(deviceOf("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120 Safari")).toBe("desktop");
    expect(deviceOf(null)).toBe("desktop");
  });
});
