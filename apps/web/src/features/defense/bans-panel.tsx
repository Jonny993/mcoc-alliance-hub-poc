"use client";

import { FIXED_BANS, MAX_EXTRA_BANS } from "@mcoc/db/schema";
import { Button } from "@mcoc/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@mcoc/ui/dialog";
import { ClassIcon } from "@mcoc/ui/class-icon";
import { Ban, Plus, X } from "lucide-react";
import { useState, useTransition } from "react";

import { ChampionPicker } from "@/features/roster/champion-picker";
import type { ChampionOption } from "@/features/roster/types";

import { addBan, removeBan } from "./actions";
import { Avatar } from "./avatar";
import { banSlotsLeft } from "./rules";
import type { BanView } from "./types";

/**
 * Champions the opposing alliance banned in this war: two fixed bans (they depend on the tier) and
 * up to five more. Banned champions cannot be used in attack.
 */
export function BansPanel({
  warId,
  bans,
  champions,
  canEdit,
}: {
  warId: number;
  bans: readonly BanView[];
  champions: readonly ChampionOption[];
  canEdit: boolean;
}) {
  const [adding, setAdding] = useState<boolean | undefined>();
  const [message, setMessage] = useState<string | undefined>();
  const [removing, setRemoving] = useState<BanView | undefined>();
  const [pending, startTransition] = useTransition();

  const send = (
    action: typeof addBan,
    data: Record<string, string | boolean | number>,
    done: () => void,
  ) => {
    const formData = new FormData();
    for (const [key, value] of Object.entries(data)) formData.set(key, String(value));
    startTransition(async () => {
      const result = await action({ ok: false }, formData);
      if (result.ok) {
        setMessage(undefined);
        done();
      } else setMessage(result.message);
    });
  };

  const group = (fixed: boolean) => {
    const list = bans.filter((ban) => ban.fixed === fixed);
    const limit = fixed ? FIXED_BANS : MAX_EXTRA_BANS;
    return (
      <div className="flex flex-col gap-2">
        <h3 className="text-small text-fg-muted">
          {fixed ? "Fixed bans" : "Other bans"} ({list.length}/{limit})
        </h3>
        <ul className="flex flex-wrap gap-2">
          {list.map((ban) => (
            <li
              key={ban.championId}
              className="border-line bg-surface flex items-center gap-2 rounded-full border py-1 pr-2 pl-1"
            >
              <Avatar {...ban} className="size-7" />
              <ClassIcon championClass={ban.championClass} size={12} />
              <span className="text-small">{ban.name}</span>
              {canEdit && (
                <button
                  type="button"
                  aria-label={`Remove ban on ${ban.name}`}
                  onClick={() => setRemoving(ban)}
                  className="text-fg-muted hover:text-danger cursor-pointer"
                >
                  <X aria-hidden className="size-4" />
                </button>
              )}
            </li>
          ))}
          {canEdit && banSlotsLeft(bans, fixed) > 0 && (
            <li>
              <Button size="sm" onClick={() => setAdding(fixed)}>
                <Plus aria-hidden /> Add
              </Button>
            </li>
          )}
          {list.length === 0 && !canEdit && <li className="text-small text-fg-muted">None</li>}
        </ul>
      </div>
    );
  };

  return (
    <section
      aria-labelledby="bans-title"
      className="rounded-card border-line bg-surface border p-4"
    >
      <h2 id="bans-title" className="heading mb-3 flex items-center gap-2 text-[15px] font-bold">
        <Ban aria-hidden className="text-danger size-4" /> Bans of the opposing alliance
      </h2>
      <p className="text-small text-fg-muted mb-3">
        Banned champions cannot be used in attack, whether or not they are on defense.
      </p>
      <div className="flex flex-col gap-4 md:flex-row md:gap-10">
        {group(true)}
        {group(false)}
      </div>
      {message && (
        <p role="alert" className="text-small text-danger mt-3">
          {message}
        </p>
      )}

      <Dialog open={adding !== undefined} onOpenChange={(open) => !open && setAdding(undefined)}>
        <DialogContent className="md:w-[min(92vw,480px)]">
          <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-5">
            <DialogTitle>{adding ? "Add a fixed ban" : "Add a ban"}</DialogTitle>
            <DialogDescription>Search the champion the opposing alliance banned.</DialogDescription>
            <ChampionPicker
              champions={champions.filter((c) => !bans.some((ban) => ban.championId === c.id))}
              disabled={pending}
              onPick={(champion) =>
                send(addBan, { warId, championId: champion.id, fixed: adding === true }, () =>
                  setAdding(undefined),
                )
              }
            />
            {message && (
              <p role="alert" className="text-small text-danger">
                {message}
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={removing !== undefined}
        onOpenChange={(open) => !open && setRemoving(undefined)}
      >
        <DialogContent className="md:w-[min(92vw,440px)]">
          <div className="flex flex-col gap-4 p-5">
            <DialogTitle>Remove this ban?</DialogTitle>
            <DialogDescription>
              {removing?.name} will no longer be banned in this war.
            </DialogDescription>
            <div className="flex gap-2">
              <Button
                variant="danger"
                disabled={pending}
                onClick={() =>
                  removing &&
                  send(removeBan, { warId, championId: removing.championId }, () =>
                    setRemoving(undefined),
                  )
                }
              >
                Remove
              </Button>
              <DialogClose asChild>
                <Button>Cancel</Button>
              </DialogClose>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
