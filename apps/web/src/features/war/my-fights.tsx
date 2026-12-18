"use client";

import type { Route } from "next";
import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";

import { ChampionAvatar } from "./champion-avatar";
import { warHref } from "./params";
import type { ChampionRef } from "./queries";
import type { PlayerSummary } from "./summary";

const PLAYER_KEY = "mcoc-war-player";
const MINE_KEY = "mcoc-war-mine-only";
const listeners = new Set<() => void>();

function read(key: string): string {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

function write(key: string, value: string) {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    // Storage disabled: the choice lasts for this visit only.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function useStored(key: string) {
  return useSyncExternalStore(
    subscribe,
    () => read(key),
    () => "",
  );
}

/**
 * "My fights": the player picks their in-game name once per device; their nodes are highlighted
 * on the map (and the rest dimmed when the toggle is on), with the list of nodes and attackers.
 */
export function MyFights({
  planId,
  bg,
  players,
  champions,
}: {
  planId: number;
  bg: number;
  players: PlayerSummary[];
  champions: Map<string, ChampionRef>;
}) {
  const stored = useStored(PLAYER_KEY);
  const mineOnly = useStored(MINE_KEY) === "1";
  const me = players.find(
    (player) => player.name.toLocaleLowerCase("en") === stored.toLocaleLowerCase("en"),
  );
  const key = me?.name.toLocaleLowerCase("en") ?? stored.toLocaleLowerCase("en");

  useEffect(() => {
    const map = document.querySelector<HTMLElement>("[data-war-map]");
    if (!map) return;
    map.dataset.me = key;
    map.toggleAttribute("data-mine-only", mineOnly && key !== "");
    for (const node of map.querySelectorAll<HTMLElement>("[data-node]")) {
      const mine = key !== "" && node.dataset.player === key;
      node.toggleAttribute("data-mine", mine);
    }
  }, [key, mineOnly, planId, bg, players]);

  return (
    <div className="rounded-card border-line bg-surface flex flex-wrap items-center gap-x-4 gap-y-2 border px-3 py-2.5">
      <label className="text-small text-fg flex items-center gap-2">
        <input
          type="checkbox"
          role="switch"
          checked={mineOnly}
          disabled={!stored}
          onChange={(event) => write(MINE_KEY, event.target.checked ? "1" : "")}
          className="peer sr-only"
        />
        <span
          aria-hidden
          className="rounded-pill border-line bg-surface-2 peer-checked:border-accent peer-checked:bg-accent peer-focus-visible:outline-accent-ink after:rounded-pill after:bg-fg relative inline-block h-5 w-9 border transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-disabled:opacity-50 after:absolute after:top-0.5 after:left-0.5 after:size-3.5 after:transition-transform peer-checked:after:translate-x-4"
        />
        My fights
      </label>

      <label className="text-small text-fg-muted flex items-center gap-2">
        I am
        <select
          value={me?.name ?? stored}
          onChange={(event) => write(PLAYER_KEY, event.target.value)}
          className="border-line bg-surface-2 text-small text-fg h-8 rounded-md border px-2"
        >
          <option value="">Choose…</option>
          {stored && !me && <option value={stored}>{stored}</option>}
          {players.map((player) => (
            <option key={player.name} value={player.name}>
              {player.name}
            </option>
          ))}
        </select>
      </label>

      {me ? (
        <>
          <span className="text-small text-fg-muted">
            {me.nodes.length} {me.nodes.length === 1 ? "fight" : "fights"} assigned
          </span>
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="text-small text-fg-muted">Your nodes:</span>
            {me.nodes.map((node) => (
              <Link
                key={node}
                href={warHref({ plan: planId, bg, node }) as Route}
                scroll={false}
                className="border-line bg-surface-2 text-small text-fg hover:border-accent-ink rounded-md border px-2 py-0.5 font-semibold"
              >
                N{node}
              </Link>
            ))}
          </span>
          {me.attackers.length > 0 && (
            <span className="flex items-center gap-1.5 md:ml-auto">
              <span className="text-small text-fg-muted">Bring:</span>
              {me.attackers.map((slug) => (
                <ChampionAvatar
                  key={slug}
                  champion={champions.get(slug)}
                  size={34}
                  label={champions.get(slug)?.name ?? slug}
                />
              ))}
            </span>
          )}
        </>
      ) : (
        stored && (
          <span className="text-small text-fg-muted">
            No fights for {stored} in this battlegroup.
          </span>
        )
      )}
    </div>
  );
}
