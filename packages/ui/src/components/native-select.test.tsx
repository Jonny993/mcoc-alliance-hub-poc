import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { NativeSelect } from "./input";

const served = (element: React.ReactElement) => {
  const page = document.createElement("div");
  page.innerHTML = renderToString(element);
  return page.querySelector("select")!;
};

const options = <option value="1">One</option>;

describe("NativeSelect before the page is ready", () => {
  it("is disabled when its choice is handled in JavaScript", () => {
    expect(served(<NativeSelect onChange={() => {}}>{options}</NativeSelect>).disabled).toBe(true);
  });

  it("stays usable as a plain form field", () => {
    expect(served(<NativeSelect name="kind">{options}</NativeSelect>).disabled).toBe(false);
  });

  it("is enabled once rendered in the browser", () => {
    render(
      <NativeSelect aria-label="Kind" onChange={() => {}}>
        {options}
      </NativeSelect>,
    );
    expect(screen.getByRole<HTMLSelectElement>("combobox").disabled).toBe(false);
  });
});
