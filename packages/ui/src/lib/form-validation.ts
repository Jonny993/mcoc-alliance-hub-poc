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

/** The sentence shown in the footer when a required field was left empty. */
export function missingMessage(): string {
  return "Some required fields are missing.";
}
