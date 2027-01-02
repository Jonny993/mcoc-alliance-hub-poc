"use client";

import { Loader } from "@mcoc/ui/loader";
import { cn } from "@mcoc/ui/lib/cn";
import { Check } from "lucide-react";
import type { Route } from "next";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createPortal } from "react-dom";

import { appLoaderVariant } from "@/lib/brand";

import { pageAfterRightsChange } from "./after-rights-change";
import { switchPlayer } from "./player-switch";
import type { MyPlayer } from "./access";

/**
 * "Playing as": the players one account has in the alliance, one tap to change. Rows are as high
 * as the others whatever they show. The choice stays on this device.
 */
export function PlayerSwitcher({
  players,
  color,
  className,
  onDone,
}: {
  players: MyPlayer[];
  /** The color of the account, the same as in Members. */
  color: string;
  className?: string | undefined;
  /** Called when the player changed, for a menu to close. */
  onDone?: (() => void) | undefined;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);
  return (
    <section
      aria-label="Playing as"
      className={cn("border-line bg-surface flex flex-col gap-1 rounded-md border p-2", className)}
    >
      <h2 className="text-caption text-fg-muted px-1 font-semibold tracking-wide uppercase">
        Playing as
      </h2>
      <ul className="flex flex-col gap-1">
        {players.map((player) => (
          <li key={player.id}>
            <button
              type="button"
              disabled={pending}
              aria-pressed={player.active}
              onClick={() =>
                startTransition(async () => {
                  setFailed(!(await switchPlayer(player.id)));
                  const leave = pageAfterRightsChange(pathname);
                  if (leave) router.replace(leave as Route);
                  else router.refresh();
                  onDone?.();
                })
              }
              style={{ borderLeftColor: color }}
              className={cn(
                "text-small flex h-12 w-full min-w-0 items-center gap-2 rounded-r-md border-l-4 px-2 text-left",
                player.active
                  ? "bg-accent-soft text-fg"
                  : "bg-surface-2 text-fg hover:bg-accent-soft",
              )}
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-semibold">{player.name}</span>
                <span className="text-caption text-fg-muted truncate">
                  {player.role === "officer" ? "officer" : "member"} · BG{player.battlegroup}
                </span>
              </span>
              {player.active && <Check aria-hidden className="text-success size-4 shrink-0" />}
            </button>
          </li>
        ))}
      </ul>
      {/* The page is read again for the new player: the same loader as a link to a view. */}
      {pending &&
        createPortal(
          <Loader variant={appLoaderVariant} size={120} fullscreen className="bg-bg/80" />,
          document.body,
        )}
      {failed && (
        <p role="alert" className="text-small text-danger px-1">
          Could not switch. Try again.
        </p>
      )}
    </section>
  );
}
