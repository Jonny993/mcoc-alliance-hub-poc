import type { SeasonView } from "./types";

/** "Zeta Alpha!" becomes "ZETA-ALPHA": letters and digits in capitals, anything else a hyphen. */
function slug(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const two = (value: number) => String(value).padStart(2, "0");

/** YYYYMMDDHHMM in the local time of the browser, so repeated downloads never share a name. */
export function exportStamp(date: Date): string {
  return `${date.getFullYear()}${two(date.getMonth() + 1)}${two(date.getDate())}${two(date.getHours())}${two(date.getMinutes())}`;
}

/** "ZA-BG1-MAP-202612201256.png" for the map, "ZA-BG1-202612201256.png" for the players table. */
export function exportFileName(
  allianceName: string,
  battlegroup: number,
  kind: "map" | "players",
  date: Date,
  /** Tells the phases apart: "ATK" for the attack images; the defense ones carry none. */
  phase?: string,
): string {
  return `${[
    slug(allianceName) || "ALLIANCE",
    `BG${battlegroup}`,
    phase,
    kind === "map" ? "MAP" : undefined,
    exportStamp(date),
  ]
    .filter(Boolean)
    .join("-")}.png`;
}

/** "ZA - Season #71 - BG1 Defense" or "ZA - Off Season - BG1 Defense". */
export function exportTitle(
  allianceName: string,
  season: Pick<SeasonView, "number" | "kind">,
  battlegroup: number,
): string {
  const when = season.kind === "off_season" ? "Off Season" : `Season #${season.number}`;
  return `${allianceName} - ${when} - BG${battlegroup} Defense`;
}
