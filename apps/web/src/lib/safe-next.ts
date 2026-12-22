/** A redirect target taken from the URL, limited to paths inside this app. */
export function safeNext(value: string | string[] | null | undefined, fallback = "/"): string {
  const next = Array.isArray(value) ? value[0] : value;
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) {
    return fallback;
  }
  return next;
}
