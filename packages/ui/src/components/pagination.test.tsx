import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Pagination, pageWindow } from "./pagination";

describe("pageWindow", () => {
  it("keeps the ends and the neighbours of the current page", () => {
    expect(pageWindow(0, 7)).toEqual([0, 1, "gap", 6]);
    expect(pageWindow(3, 7)).toEqual([0, "gap", 2, 3, 4, "gap", 6]);
    expect(pageWindow(1, 3)).toEqual([0, 1, 2]);
    expect(pageWindow(0, 1)).toEqual([0]);
  });
});

describe("Pagination", () => {
  it("says which rows are shown and moves between pages", async () => {
    const onPageChange = vi.fn();
    render(
      <Pagination page={1} pageCount={7} total={340} pageSize={50} onPageChange={onPageChange} />,
    );
    expect(screen.getByText("51–100 of 340")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(onPageChange).toHaveBeenCalledWith(2);
    await userEvent.click(screen.getByRole("button", { name: "First page" }));
    expect(onPageChange).toHaveBeenCalledWith(0);
  });

  it("turns the arrows off at the ends", () => {
    render(<Pagination page={0} pageCount={1} total={3} pageSize={50} onPageChange={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
    expect(screen.getByText("1–3 of 3")).toBeInTheDocument();
  });

  it("lets the size change", async () => {
    const onPageSizeChange = vi.fn();
    render(
      <Pagination
        page={0}
        pageCount={2}
        total={80}
        pageSize={50}
        pageSizes={[25, 50, 100]}
        onPageChange={vi.fn()}
        onPageSizeChange={onPageSizeChange}
      />,
    );
    await userEvent.selectOptions(screen.getByLabelText("Rows per page"), "25");
    expect(onPageSizeChange).toHaveBeenCalledWith(25);
  });
});
