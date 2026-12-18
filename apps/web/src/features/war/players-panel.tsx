import { CircleAlert, CircleCheck } from "lucide-react";

import { ChampionAvatar } from "./champion-avatar";
import type { ChampionRef } from "./queries";
import type { BattlegroupSummary } from "./summary";

/** Plan status and the battlegroup's players with their fights, as in the reference sidebar. */
export function PlayersPanel({
  summary,
  champions,
}: {
  summary: BattlegroupSummary;
  champions: Map<string, ChampionRef>;
}) {
  return (
    <aside
      aria-label="Battlegroup players"
      className="rounded-card border-line bg-surface flex flex-col gap-4 border p-4"
    >
      {summary.complete ? (
        <p className="heading text-class-science flex items-center gap-2 text-[17px] font-bold">
          <CircleCheck aria-hidden className="size-5" />
          Plan complete
        </p>
      ) : (
        <p className="heading text-fg flex items-center gap-2 text-[17px] font-bold">
          <CircleAlert aria-hidden className="text-accent-ink size-5" />
          {summary.defenders === 0
            ? "No defenders yet"
            : `${summary.unassigned.length} fights to assign`}
        </p>
      )}

      <div className="border-line flex items-baseline justify-between gap-2 border-t pt-3">
        <h2 className="text-small text-fg font-semibold">Players in the battlegroup</h2>
        {summary.unassigned.length > 0 && (
          <span className="text-small text-danger">{summary.unassigned.length} to assign</span>
        )}
      </div>

      {summary.players.length === 0 ? (
        <p className="text-small text-fg-muted">Open a node and pick who fights it.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-2">
          {summary.players.map((player) => (
            <li
              key={player.name}
              data-player-card={player.name.toLocaleLowerCase("en")}
              className="border-line border-l-class-science bg-surface-2/40 flex flex-col gap-1.5 rounded-md border border-l-[3px] p-2.5"
            >
              <span className="text-body-strong text-fg truncate">{player.name}</span>
              <span className="text-caption text-fg-muted">
                {[
                  player.path,
                  `${player.nodes.length} ${player.nodes.length === 1 ? "fight" : "fights"}`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
              {player.attackers.length > 0 && (
                <span className="flex flex-wrap gap-1">
                  {player.attackers.map((slug) => (
                    <ChampionAvatar
                      key={slug}
                      champion={champions.get(slug)}
                      size={28}
                      label={champions.get(slug)?.name ?? slug}
                    />
                  ))}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
