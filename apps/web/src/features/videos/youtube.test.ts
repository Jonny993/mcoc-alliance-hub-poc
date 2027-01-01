import { describe, expect, it } from "vitest";

import { embedUrl, parseStart, parseYouTube, watchUrl } from "./youtube";

describe("parseYouTube", () => {
  it("reads the usual link shapes", () => {
    for (const link of [
      "https://youtu.be/dQw4w9WgXcQ",
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ&feature=share",
      "https://m.youtube.com/shorts/dQw4w9WgXcQ",
      "https://www.youtube.com/live/dQw4w9WgXcQ?si=x",
      "https://www.youtube.com/embed/dQw4w9WgXcQ",
    ]) {
      expect(parseYouTube(link)?.id).toBe("dQw4w9WgXcQ");
    }
  });

  it("reads the start second", () => {
    expect(parseYouTube("https://youtu.be/dQw4w9WgXcQ?t=12")?.startSeconds).toBe(12);
    expect(parseYouTube("https://youtu.be/dQw4w9WgXcQ?t=1m5s")?.startSeconds).toBe(65);
  });

  it("refuses anything else", () => {
    for (const link of [
      "",
      "not a link",
      "https://vimeo.com/123456789",
      "https://youtube.com/watch?v=short",
      "https://evil.example/youtu.be/dQw4w9WgXcQ",
      "javascript:alert(1)",
      "https://www.youtube.com/playlist?list=PL1234567890A",
    ]) {
      expect(parseYouTube(link)).toBeNull();
    }
  });
});

describe("parseStart", () => {
  it("understands seconds and h/m/s", () => {
    expect(parseStart("90")).toBe(90);
    expect(parseStart("1h2m3s")).toBe(3723);
    expect(parseStart("abc")).toBe(0);
    expect(parseStart(null)).toBe(0);
  });
});

describe("urls", () => {
  it("builds the embed and the watch link", () => {
    expect(embedUrl({ id: "dQw4w9WgXcQ", startSeconds: 12 })).toBe(
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&autoplay=1&playsinline=0&start=12",
    );
    expect(watchUrl({ id: "dQw4w9WgXcQ", startSeconds: 0 })).toBe(
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    );
  });
});
