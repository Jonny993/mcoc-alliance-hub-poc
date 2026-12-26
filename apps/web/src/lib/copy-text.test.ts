// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

import { copyText } from "./copy-text";

describe("copyText without the clipboard API (plain http)", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.unstubAllGlobals();
  });

  it("copies from inside the open dialog, where the focus may go", async () => {
    vi.stubGlobal("navigator", {});
    document.body.innerHTML = '<div role="dialog"></div>';
    const dialog = document.querySelector("[role=dialog]")!;
    let from: Element | null | undefined;
    document.execCommand = vi.fn(() => {
      from = document.querySelector("textarea")?.parentElement;
      return true;
    });
    expect(await copyText("link")).toBe(true);
    expect(from).toBe(dialog);
    expect(document.querySelector("textarea")).toBeNull();
  });
});
