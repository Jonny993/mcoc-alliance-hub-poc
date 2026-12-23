/**
 * One line that identifies the running build, shown at the end of Settings so a new deployment can
 * be told apart from the previous one. `ref` and `commit` come from Vercel.
 */
export function formatBuildInfo({
  ref,
  commit,
  builtAt,
}: {
  ref?: string | undefined;
  commit?: string | undefined;
  builtAt?: string | undefined;
}): string {
  const source = commit ? [ref, commit.slice(0, 7)] : ["local"];
  const date = builtAt
    ? new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Europe/Rome",
        timeZoneName: "short",
      }).format(new Date(builtAt))
    : undefined;
  return [...source, date].filter(Boolean).join(" · ");
}
