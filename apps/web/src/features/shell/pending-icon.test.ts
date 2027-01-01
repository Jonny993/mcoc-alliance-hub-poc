import { Home } from "lucide-react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { withPendingIcon } from "./pending-icon";

const status = vi.hoisted(() => ({ pending: false }));
vi.mock("next/link", () => ({ useLinkStatus: () => status }));

describe("withPendingIcon", () => {
  beforeEach(() => {
    status.pending = false;
  });

  it("shows the icon while the link is idle", () => {
    const Icon = withPendingIcon(Home);
    const html = renderToStaticMarkup(createElement(Icon, { className: "size-[22px]" }));
    expect(html).toContain("<svg");
    expect(html).not.toContain('data-slot="spinner"');
  });

  it("shows a spinner of the same size in place of the icon while the page loads", () => {
    status.pending = true;
    const Icon = withPendingIcon(Home);
    const html = renderToStaticMarkup(createElement(Icon, { className: "size-[22px]" }));
    expect(html).toContain('data-slot="spinner"');
    expect(html).toContain("size-[22px]");
  });

  it("returns the same component for the same icon", () => {
    expect(withPendingIcon(Home)).toBe(withPendingIcon(Home));
  });
});
