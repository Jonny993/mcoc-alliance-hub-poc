import { USER_AGENT } from "../wiki/source";

import { parseChampion, parseShared } from "./parse";
import type { PrestigeListEntry } from "./match";

/** Where the prestige data is read from. Kept as one constant so a change of address is one edit. */
export const PRESTIGE_SOURCE = "mcoc-prestige";
export const PRESTIGE_ORIGIN = "https://summoners-hub.shared.mcoc-cdn.net/production";

/** Pause between two downloads, so the weekly refresh stays gentle on the server. */
export const REQUEST_DELAY_MS = 300;

async function get(url: string, etag?: string | null): Promise<Response> {
  const headers: Record<string, string> = { "user-agent": USER_AGENT, accept: "application/json" };
  if (etag) headers["if-none-match"] = etag;
  const response = await fetch(url, { headers });
  if (!response.ok && response.status !== 304) {
    throw new Error(`${url} answered ${response.status}`);
  }
  return response;
}

/** The files as the server sent them: kept as they are for the saved copy, parsed afterwards. */
export async function fetchChampionListRaw(): Promise<unknown> {
  return (await get(`${PRESTIGE_ORIGIN}/champions_map.json`)).json();
}

export function parseChampionList(raw: unknown): PrestigeListEntry[] {
  if (!Array.isArray(raw)) throw new Error("The champion list is not an array");
  return raw.flatMap((item: unknown) => {
    if (typeof item !== "object" || item === null) return [];
    const { id, en } = item as { id?: unknown; en?: unknown };
    return typeof id === "string" && typeof en === "string" ? [{ id, name: en }] : [];
  });
}

export async function fetchSharedRaw(): Promise<unknown> {
  return (await get(`${PRESTIGE_ORIGIN}/shared_prestige_calc.json`)).json();
}

export { parseChampion, parseShared };

export interface FetchedChampionRaw {
  /** Null when the server says the file has not changed since `etag`. */
  raw: unknown;
  etag: string | null;
}

export async function fetchChampionRaw(
  id: string,
  etag?: string | null,
): Promise<FetchedChampionRaw> {
  const response = await get(`${PRESTIGE_ORIGIN}/${id}/${id}_prestige_calc.json`, etag);
  if (response.status === 304) return { raw: null, etag: etag ?? null };
  return { raw: await response.json(), etag: response.headers.get("etag") };
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
