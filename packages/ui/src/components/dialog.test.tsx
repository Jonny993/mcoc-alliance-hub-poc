import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogForm,
  DialogHeader,
  DialogTitle,
} from "./dialog";

const form = (
  <Dialog open>
    <DialogContent aria-describedby={undefined}>
      <DialogForm>
        <DialogHeader>
          <DialogTitle>Rename</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <input aria-label="Name" />
        </DialogBody>
        <DialogFooter message={<p role="alert">Taken</p>}>
          <button type="submit">Save</button>
        </DialogFooter>
      </DialogForm>
    </DialogContent>
  </Dialog>
);

describe("Dialog", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("keeps the header and the actions outside the part that scrolls", () => {
    render(form);
    const body = screen.getByRole("textbox").closest("[data-slot=dialog-body]");
    expect(body).toHaveClass("overflow-y-auto", "min-h-0", "flex-1");
    expect(body).not.toContainElement(screen.getByRole("button", { name: "Save" }));
    expect(body).not.toContainElement(screen.getByRole("heading", { name: "Rename" }));
    expect(body).not.toContainElement(screen.getByRole("alert"));
  });

  it("fits above the on-screen keyboard", () => {
    const viewport = Object.assign(new EventTarget(), { height: 768, offsetTop: 0 });
    vi.stubGlobal("visualViewport", viewport);
    render(form);
    const dialog = screen.getByRole("dialog");
    expect(dialog.style.getPropertyValue("--dialog-height")).toBe("");
    act(() => {
      Object.assign(viewport, { height: 400, offsetTop: 12 });
      viewport.dispatchEvent(new Event("resize"));
    });
    expect(dialog.style.getPropertyValue("--dialog-height")).toBe("400px");
    expect(dialog.style.getPropertyValue("--dialog-top")).toBe("12px");
  });
});
