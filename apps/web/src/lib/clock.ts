/** Whether a reader is used to AM and PM, from the languages their browser sends. */
export function prefersAmPm(acceptLanguage: string | null): boolean {
  const [language] = (acceptLanguage ?? "").split(/[,;]/);
  try {
    const { hourCycle } = new Intl.DateTimeFormat(language?.trim() || "en-GB", {
      hour: "numeric",
    }).resolvedOptions();
    return hourCycle === "h12" || hourCycle === "h11";
  } catch {
    // "*" or something that is not a language.
    return false;
  }
}

/** "19:22", or "7:22 PM". */
export function formatTime(at: number | Date, timeZone: string, amPm: boolean): string {
  return new Intl.DateTimeFormat("en", {
    hour: amPm ? "numeric" : "2-digit",
    minute: "2-digit",
    hourCycle: amPm ? "h12" : "h23",
    timeZone,
  })
    .format(at)
    .replace(/\s/g, " ");
}
