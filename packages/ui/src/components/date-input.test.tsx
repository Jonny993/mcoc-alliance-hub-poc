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

describe("Input type=number", () => {
  it("drops leading zeros while typing", () => {
    render(<Input type="number" aria-label="Minutes" min={0} max={59} />);
    const field = screen.getByLabelText("Minutes") as HTMLInputElement;
    fireEvent.input(field, { target: { value: "011" } });
    expect(field.value).toBe("11");
    fireEvent.input(field, { target: { value: "0" } });
    expect(field.value).toBe("0");
  });

  it("brings the number back into range when the field is left", () => {
    render(<Input type="number" aria-label="Minutes" min={0} max={59} />);
    const field = screen.getByLabelText("Minutes") as HTMLInputElement;
    fireEvent.input(field, { target: { value: "555" } });
    expect(field.value).toBe("555");
    fireEvent.blur(field);
    expect(field.value).toBe("59");
  });
});
