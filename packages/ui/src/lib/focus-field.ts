const TEXT_FIELD =
  "textarea, input:not([type=checkbox], [type=radio], [type=button], [type=submit], [type=range], [type=file], [type=color])";

const isTouch = () => window.matchMedia?.("(pointer: coarse)").matches ?? false;

/**
 * Focuses a field without letting iOS move the page. iOS scrolls the visual viewport to centre the
 * field above the keyboard, even when it would stay visible, and a fixed panel goes up and down with
 * it. It looks at where the field is at the moment of the focus, so for that moment the field is
 * above the screen, where there is nothing to scroll to. It is back before the next paint.
 */
export function focusField(field: HTMLElement) {
  if (!isTouch() || document.activeElement === field) {
    field.focus({ preventScroll: true });
    return;
  }
  const { transform } = field.style;
  field.style.transform = "translateY(-2000px)";
  field.focus({ preventScroll: true });
  window.requestAnimationFrame(() => {
    field.style.transform = transform;
  });
}

/** For `onMouseDown` on a panel: a tap on one of its text fields goes through `focusField`. */
export function focusTappedField(event: { target: EventTarget; preventDefault: () => void }): void {
  const { target } = event;
  if (!isTouch() || !(target instanceof HTMLElement) || !target.matches(TEXT_FIELD)) return;
  // Already focused: the tap moves the caret, leave it to the browser.
  if (document.activeElement === target || target.matches(":disabled")) return;
  event.preventDefault();
  focusField(target);
}
