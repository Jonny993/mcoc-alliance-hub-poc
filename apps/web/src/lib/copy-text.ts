/**
 * Copies text to the clipboard. `navigator.clipboard` only exists on secure pages (https or localhost):
 * on a phone opening the app from a local network address it is missing, so fall back to the old way.
 * Returns false when nothing could be copied.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Refused (permissions, no focus): try the fallback below.
  }
  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  // Off screen, and at 16px so iOS does not zoom into it.
  field.style.cssText = "position:fixed;top:0;left:-9999px;font-size:16px;opacity:0";
  // Inside the open dialog, when there is one: its focus trap takes the focus back from anything outside.
  const dialog = [...document.querySelectorAll("[role=dialog]")].at(-1);
  (dialog ?? document.body).append(field);
  field.focus();
  field.select();
  field.setSelectionRange(0, text.length);
  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    field.remove();
  }
}
