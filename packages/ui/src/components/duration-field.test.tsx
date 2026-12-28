import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import { DayTimeField, DurationField, type Duration } from "./duration-field";

function Duration48() {
  const [value, setValue] = useState<Duration>({ days: 1, hours: 6, minutes: 38 });
  return <DurationField value={value} onChange={setValue} />;
}

describe("DurationField", () => {
  it("offers days up to the maximum, 24 hours and 60 minutes", () => {
    render(<Duration48 />);
    expect(screen.getByLabelText("Days").querySelectorAll("option")).toHaveLength(3);
    expect(screen.getByLabelText("Hours").querySelectorAll("option")).toHaveLength(24);
    expect(screen.getByLabelText("Minutes").querySelectorAll("option")).toHaveLength(60);
  });

  it("shows and changes the value", () => {
    render(<Duration48 />);
    expect((screen.getByLabelText("Days") as HTMLSelectElement).value).toBe("1");
    fireEvent.change(screen.getByLabelText("Minutes"), { target: { value: "5" } });
    expect((screen.getByLabelText("Minutes") as HTMLSelectElement).value).toBe("5");
  });
});

describe("DayTimeField", () => {
  it("reports the day and the time that change", () => {
    const seen: unknown[] = [];
    render(
      <DayTimeField
        days={[
          { value: "a", label: "Sat" },
          { value: "b", label: "Sun" },
        ]}
        day="a"
        time="21:30"
        onChange={(value) => seen.push(value)}
      />,
    );
    fireEvent.change(screen.getByLabelText("Day"), { target: { value: "b" } });
    expect(seen).toEqual([{ day: "b", time: "21:30" }]);
  });
});
