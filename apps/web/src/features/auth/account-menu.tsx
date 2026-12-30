"use client";

import { Popover, PopoverContent, PopoverTrigger } from "@mcoc/ui/popover";
import { ChevronUp } from "lucide-react";
import { useState, type ReactNode } from "react";

import type { MyPlayer } from "./access";
import { PlayerSwitcher } from "./player-switcher";
import { TestAsPlayer } from "./test-as-player";

/**
 * The signed-in card of the desktop sidebar: a tap on the name opens, upward, the players of the
 * account and the hub admin's test switch. Without either it is just the name.
 */
export function AccountMenu({
  children,
  players,
  color,
  canTest,
  testing,
}: {
  /** The avatar, name and role. */
  children: ReactNode;
  players: MyPlayer[];
  color: string;
  canTest: boolean;
  testing: boolean;
}) {
  const [open, setOpen] = useState(false);
  const several = players.length > 1;
  if (!several && !canTest)
    return <div className="flex min-w-0 flex-1 items-center gap-3">{children}</div>;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Players and test mode"
          className="hover:bg-accent-soft flex min-w-0 flex-1 items-center gap-2 rounded-md text-left"
        >
          {children}
          <ChevronUp aria-hidden className="text-fg-muted -ml-1 size-4 shrink-0" />
        </button>
      </PopoverTrigger>
      <PopoverContent side="top" align="start" className="flex w-72 flex-col gap-2">
        {several && (
          <PlayerSwitcher
            players={players}
            color={color}
            className="border-0 bg-transparent p-0"
            onDone={() => setOpen(false)}
          />
        )}
        {canTest && (
          <TestAsPlayer
            on={testing}
            className="border-0 bg-transparent p-0"
            onDone={() => setOpen(false)}
          />
        )}
      </PopoverContent>
    </Popover>
  );
}
