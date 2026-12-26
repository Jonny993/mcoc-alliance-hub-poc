import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Pencil, Trash2 } from "lucide-react";
import { describe, expect, it, vi } from "vitest";

import { RowActions } from "./row-actions";

const edit = { label: "Edit Thor", menuLabel: "Edit", icon: Pencil, onSelect: vi.fn() };
const remove = { label: "Remove Thor", menuLabel: "Remove", icon: Trash2, onSelect: vi.fn() };

describe("RowActions", () => {
  it("groups two or more actions in a menu", async () => {
    const user = userEvent.setup();
    render(<RowActions name="Thor" actions={[edit, remove]} />);
    await user.click(screen.getByRole("button", { name: "Actions for Thor" }));
    await user.click(screen.getByRole("menuitem", { name: "Remove" }));
    expect(remove.onSelect).toHaveBeenCalledOnce();
  });

  it("keeps a single action as its own button", () => {
    render(<RowActions name="Thor" actions={[edit]} />);
    expect(screen.queryByRole("button", { name: "Actions for Thor" })).toBeNull();
    // One button for the phone layout and one for the wider one: CSS shows only one.
    expect(screen.getAllByRole("button", { name: "Edit Thor" })).toHaveLength(2);
  });
});
