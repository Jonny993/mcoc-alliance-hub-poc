import { USER_AGENT } from "../wiki/source";

import { parseChampion, parseShared } from "./parse";
import type { PrestigeChampion, PrestigeShared } from "./types";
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

export async function fetchChampionList(): Promise<PrestigeListEntry[]> {
  const raw: unknown = await (await get(`${PRESTIGE_ORIGIN}/champions_map.json`)).json();
  if (!Array.isArray(raw)) throw new Error("The champion list is not an array");
  return raw.flatMap((item: unknown) => {
    if (typeof item !== "object" || item === null) return [];
    const { id, en } = item as { id?: unknown; en?: unknown };
    return typeof id === "string" && typeof en === "string" ? [{ id, name: en }] : [];
  });
}

export async function fetchShared(): Promise<PrestigeShared> {
  return parseShared(await (await get(`${PRESTIGE_ORIGIN}/shared_prestige_calc.json`)).json());
}

export interface FetchedChampion {
  /** Null when the server says the file has not changed since `etag`. */
  data: PrestigeChampion | null;
  etag: string | null;
}

export async function fetchChampion(id: string, etag?: string | null): Promise<FetchedChampion> {
  const response = await get(`${PRESTIGE_ORIGIN}/${id}/${id}_prestige_calc.json`, etag);
  if (response.status === 304) return { data: null, etag: etag ?? null };
  return { data: parseChampion(await response.json()), etag: response.headers.get("etag") };
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
