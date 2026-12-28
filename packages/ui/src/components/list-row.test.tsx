import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ListRow, SWIPE_REMOVE_DISTANCE } from "./list-row";

afterEach(() => vi.useRealTimers());

function drag(target: HTMLElement, dx: number, dy = 0) {
  const base = { pointerId: 1, pointerType: "touch", isPrimary: true };
  fireEvent.pointerDown(target, { ...base, clientX: 300, clientY: 100 });
  fireEvent.pointerMove(target, { ...base, clientX: 300 + dx, clientY: 100 + dy });
  fireEvent.pointerUp(target, { ...base, clientX: 300 + dx, clientY: 100 + dy });
}

function setup(onSwipeRemove = vi.fn()) {
  render(
    <ul>
      <ListRow title="Plan ready" onSwipeRemove={onSwipeRemove} />
    </ul>,
  );
  // The part that slides holds the title.
  return {
    onSwipeRemove,
    slider: screen.getByText("Plan ready").closest("li")!.firstElementChild!
      .nextElementSibling as HTMLElement,
  };
}

describe("ListRow swipe to remove", () => {
  it("removes the row after a long swipe to the left", () => {
    vi.useFakeTimers();
    const { onSwipeRemove, slider } = setup();
    drag(slider, -SWIPE_REMOVE_DISTANCE - 10);
    act(() => vi.advanceTimersByTime(200));
    expect(onSwipeRemove).toHaveBeenCalledOnce();
  });

  it("keeps the row after a short swipe", () => {
    vi.useFakeTimers();
    const { onSwipeRemove, slider } = setup();
    drag(slider, -(SWIPE_REMOVE_DISTANCE - 30));
    act(() => vi.advanceTimersByTime(200));
    expect(onSwipeRemove).not.toHaveBeenCalled();
  });

  it("leaves vertical movement to the page", () => {
    vi.useFakeTimers();
    const { onSwipeRemove, slider } = setup();
    drag(slider, -140, 160);
    act(() => vi.advanceTimersByTime(200));
    expect(onSwipeRemove).not.toHaveBeenCalled();
  });

  it("ignores a swipe to the right", () => {
    vi.useFakeTimers();
    const { onSwipeRemove, slider } = setup();
    drag(slider, 200);
    act(() => vi.advanceTimersByTime(200));
    expect(onSwipeRemove).not.toHaveBeenCalled();
  });
});
