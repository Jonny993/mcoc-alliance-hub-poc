/** What of a click event tells a plain tap from "open in a new tab" and the like. */
type Click = Pick<MouseEvent, "button" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey">;

/** A plain tap on the link of the page already open (same path and search params). */
export function reopensPage(
  click: Click,
  href: string,
  location: Pick<Location, "pathname" | "search">,
): boolean {
  const modified = click.metaKey || click.ctrlKey || click.shiftKey || click.altKey;
  return click.button === 0 && !modified && href === location.pathname + location.search;
}
