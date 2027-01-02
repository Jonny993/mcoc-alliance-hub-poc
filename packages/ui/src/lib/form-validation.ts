/** The first field the browser would refuse, so a dialog can say so in its own style. */
export function firstInvalid(form: HTMLFormElement): HTMLElement | null {
  for (const element of Array.from(form.elements)) {
    if (
      (element instanceof HTMLInputElement ||
        element instanceof HTMLSelectElement ||
        element instanceof HTMLTextAreaElement) &&
      !element.checkValidity()
    ) {
      return element;
    }
  }
  return null;
}

/** The label of a field: its own `aria-label`, or the caption of the label around it. */
export function fieldName(field: HTMLElement): string {
  const own = field.getAttribute("aria-label");
  if (own) return own;
  const text = Array.from(field.closest("label")?.childNodes ?? [])
    .filter((node) => node.nodeType === Node.TEXT_NODE)
    .map((node) => node.textContent)
    .join("");
  return text.replace(/\(optional\)/i, "").trim();
}

/** The sentence shown in the footer for a missing field (`""` when the field has no caption). */
export function missingMessage(name: string): string {
  return name ? `Fill in “${name}”.` : "Fill in the highlighted field.";
}
