import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Input } from "./input";

describe("Input type=date", () => {
  afterEach(() => vi.unstubAllGlobals());

  const clear = (touch: boolean) => {
    vi.stubGlobal("matchMedia", () => ({ matches: touch }));
    render(<Input type="date" aria-label="Starts on" defaultValue="2026-12-26" />);
    const field = screen.getByLabelText("Starts on");
    field.focus();
    fireEvent.change(field, { target: { value: "" } });
    return field;
  };

  it("closes the phone's calendar when the date is reset", () => {
    expect(clear(true)).not.toHaveFocus();
  });

  it("keeps the focus with a mouse, where the field is empty while a date is typed", () => {
    expect(clear(false)).toHaveFocus();
  });
});
