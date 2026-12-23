const TEXT_FIELD =
  "textarea, input:not([type=checkbox], [type=radio], [type=button], [type=submit], [type=range], [type=file], [type=color])";

/** A phone or tablet: focusing a field opens the keyboard, and focusing a select opens its list. */
export const isTouch = () => window.matchMedia?.("(pointer: coarse)").matches ?? false;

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
  field.style.transform = "translateY(-2000px)";
  field.focus({ preventScroll: true });
  window.requestAnimationFrame(() => {
    // Always cleared, never put back to what it was: two calls in one frame would keep it away.
    field.style.removeProperty("transform");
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

/**
 * Radix's `onOpenAutoFocus` without its default, the first field: a phone would open the keyboard, or
 * the list of a select. Focus goes to the field that asks for it (`data-autofocus`, on the field or on a
 * `ChampionSearch`), which may have lost it to a menu that was still closing, and otherwise to the
 * dialog itself.
 */
export function focusOnOpen(event: Event) {
  event.preventDefault();
  const dialog = event.currentTarget as HTMLElement;
  const field = dialog.querySelector<HTMLElement>("input[data-autofocus], [data-autofocus] input");
  if (field) focusField(field);
  else dialog.focus({ preventScroll: true });
}
