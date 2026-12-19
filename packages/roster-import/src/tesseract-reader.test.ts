import { describe, expect, it } from "vitest";
import { encodeBmp } from "./tesseract-reader";
import { solid } from "./test-images";

describe("encodeBmp", () => {
  it("writes a valid 24-bit BMP with padded rows", () => {
    const bmp = encodeBmp(solid(3, 2, [10, 20, 30]));
    expect(String.fromCharCode(bmp[0]!, bmp[1]!)).toBe("BM");
    const view = new DataView(bmp.buffer);
    expect(view.getInt32(18, true)).toBe(3);
    expect(view.getInt32(22, true)).toBe(2);
    expect(bmp.length).toBe(54 + 12 * 2); // 3 px * 3 bytes = 9, padded to 12
    expect([bmp[54], bmp[55], bmp[56]]).toEqual([30, 20, 10]); // BGR
  });
});
