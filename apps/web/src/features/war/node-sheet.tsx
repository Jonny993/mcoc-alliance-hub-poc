"use client";

import { Button } from "@mcoc/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@mcoc/ui/dialog";
import type { WarNodePlan } from "@mcoc/db/schema";
import { Play, Zap } from "lucide-react";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";

import { saveNode, type ActionState } from "./actions";
import { ChampionAvatar } from "./champion-avatar";
import { ChampionPicker } from "./champion-picker";
import { sectionLabels, sectionOf } from "./map";
import type { ChampionRef } from "./queries";

function Side({
  title,
  tone,
  champion,
  onChange,
  disabled,
  footer,
}: {
  title: string;
  tone: "defender" | "attacker";
  champion: ChampionRef | undefined;
  onChange: () => void;
  disabled: boolean;
  footer?: React.ReactNode;
}) {
  return (
    <div
      className={
        tone === "defender"
          ? "flex flex-col items-center gap-1.5 bg-[color-mix(in_srgb,var(--danger)_14%,var(--surface))] px-3 py-3"
          : "flex flex-col items-center gap-1.5 bg-[color-mix(in_srgb,var(--class-science)_14%,var(--surface))] px-3 py-3"
      }
    >
      <span
        className={
          tone === "defender"
            ? "text-overline text-danger uppercase"
            : "text-overline text-class-science uppercase"
        }
      >
        {title}
      </span>
      <ChampionAvatar champion={champion} size={72} />
      <span className="heading text-fg max-w-full truncate text-[15px] font-bold">
        {champion?.name ?? "Not set"}
      </span>
      {!disabled && (
        <Button type="button" size="sm" onClick={onChange}>
          {champion ? "Change" : "Choose"}
        </Button>
      )}
      {footer}
    </div>
  );
}

/**
 * Node editor in a side panel: defender vs attacker, who fights it, the fight strategy, a video
 * link and the node effects. The URL (`?node=`) opens it, closing goes back to the map.
 */
export function NodeSheet({
  planId,
  bg,
  node,
  plan,
  champions,
  players,
  closeHref,
  canEdit,
}: {
  planId: number;
  bg: number;
  node: number;
  plan: WarNodePlan | undefined;
  champions: ChampionRef[];
  players: string[];
  closeHref: string;
  canEdit: boolean;
}) {
  const router = useRouter();
  const bySlug = new Map(champions.map((champion) => [champion.slug, champion]));
  const [defender, setDefender] = useState(plan?.defender);
  const [attacker, setAttacker] = useState(plan?.attacker);
  const [picking, setPicking] = useState<"defender" | "attacker" | undefined>();
  const [state, formAction, pending] = useActionState<ActionState, FormData>(saveNode, {
    ok: false,
  });

  useEffect(() => {
    if (state.ok && state.savedAt) router.refresh();
  }, [router, state]);

  const section = sectionLabels[sectionOf(node)];
  const close = () => router.push(closeHref as Route, { scroll: false });

  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent variant="side" onOpenAutoFocus={(event) => event.preventDefault()}>
        <form action={formAction} className="flex min-h-0 flex-1 flex-col">
          <input type="hidden" name="planId" value={planId} />
          <input type="hidden" name="bg" value={bg} />
          <input type="hidden" name="node" value={node} />
          <input type="hidden" name="defender" value={defender ?? ""} />
          <input type="hidden" name="attacker" value={attacker ?? ""} />

          <header className="border-line border-b px-4 py-3 pr-14">
            <DialogDescription className="text-overline uppercase">
              BG{bg} · {section}
            </DialogDescription>
            <DialogTitle className="text-[22px]">Node {node}</DialogTitle>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="relative grid grid-cols-2">
              <Side
                title="Defender"
                tone="defender"
                champion={defender ? bySlug.get(defender) : undefined}
                onChange={() => setPicking("defender")}
                disabled={!canEdit}
              />
              <span className="rounded-pill border-line bg-bg text-fg absolute top-1/2 left-1/2 z-10 inline-flex size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center border text-[11px] font-bold">
                VS
              </span>
              <Side
                title="Attacker"
                tone="attacker"
                champion={attacker ? bySlug.get(attacker) : undefined}
                onChange={() => setPicking("attacker")}
                disabled={!canEdit}
              />
            </div>

            <div className="flex flex-col gap-6 p-4">
              <section className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="heading text-fg text-[17px] font-bold">Who fights it</h3>
                  <span className="text-caption text-fg-muted">Player name in the game</span>
                </div>
                <label className="sr-only" htmlFor="node-player">
                  Player
                </label>
                <input
                  id="node-player"
                  name="player"
                  list="war-players"
                  defaultValue={plan?.player ?? ""}
                  maxLength={40}
                  disabled={!canEdit}
                  placeholder="e.g. IlJoo"
                  autoComplete="off"
                  className="rounded-card border-line bg-bg text-body text-fg placeholder:text-fg-muted focus:border-accent-ink h-11 border px-3.5 outline-none disabled:opacity-60"
                />
                <datalist id="war-players">
                  {players.map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
              </section>

              <section className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="heading text-fg text-[17px] font-bold">Fight strategy</h3>
                  <span className="text-caption text-fg-muted">The plan for whoever attacks</span>
                </div>
                <label className="text-small text-fg" htmlFor="node-strategy">
                  Fight plan
                </label>
                <textarea
                  id="node-strategy"
                  name="strategy"
                  defaultValue={plan?.strategy ?? ""}
                  maxLength={1000}
                  rows={4}
                  disabled={!canEdit}
                  placeholder="e.g. Don't parry at once, bait the SP1, build 5 charges and fire the SP2…"
                  className="rounded-card border-line bg-bg text-body text-fg placeholder:text-fg-muted focus:border-accent-ink resize-y border px-3.5 py-3 outline-none disabled:opacity-60"
                />
              </section>

              <section className="border-line flex flex-col gap-2 border-t pt-5">
                <div className="flex items-baseline justify-between gap-2">
                  <div>
                    <span className="text-caption text-danger">Video room</span>
                    <h3 className="heading text-fg text-[17px] font-bold">
                      The fight, in practice
                    </h3>
                  </div>
                  <span className="text-caption text-fg-muted">Optional</span>
                </div>
                <label className="text-small text-fg" htmlFor="node-video">
                  Link a YouTube video
                </label>
                <div className="rounded-card border-line bg-bg focus-within:border-accent-ink flex h-12 items-center gap-2.5 border px-3.5">
                  <Play aria-hidden className="fill-danger text-danger size-4" />
                  <input
                    id="node-video"
                    name="videoUrl"
                    type="url"
                    inputMode="url"
                    defaultValue={plan?.videoUrl ?? ""}
                    maxLength={300}
                    disabled={!canEdit}
                    placeholder="Paste the fight link…"
                    className="text-body text-fg placeholder:text-fg-muted min-w-0 flex-1 bg-transparent outline-none disabled:opacity-60"
                  />
                </div>
                {plan?.videoUrl && (
                  <a
                    href={plan.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-small text-accent-ink self-start underline"
                  >
                    Watch the saved video
                  </a>
                )}
              </section>

              <section className="border-line flex flex-col gap-2 border-t pt-5">
                <h3 className="heading text-fg flex items-center gap-2 text-[15px] font-bold uppercase">
                  <span className="border-line text-class-mutant inline-flex size-6 items-center justify-center rounded-md border">
                    <Zap aria-hidden className="size-3.5" />
                  </span>
                  Node effects
                </h3>
                <p className="border-line border-l-class-mutant bg-surface-2/40 text-small text-fg-muted rounded-md border border-l-[3px] p-3">
                  The season&apos;s node effects are not loaded yet. They will appear here with the
                  map data.
                </p>
              </section>
            </div>
          </div>

          <footer className="border-line border-t p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
            {canEdit ? (
              <>
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full"
                  disabled={pending}
                >
                  {pending ? "Saving…" : "Save plan"}
                </Button>
                <p
                  role="status"
                  aria-live="polite"
                  className={
                    state.ok
                      ? "text-small text-class-science mt-2 text-center"
                      : "text-small text-danger mt-2 text-center"
                  }
                >
                  {state.message ?? ""}
                </p>
              </>
            ) : (
              <p className="text-small text-fg-muted text-center">
                Read-only: editing arrives with accounts.
              </p>
            )}
          </footer>
        </form>

        <ChampionPicker
          open={picking !== undefined}
          onOpenChange={(open) => !open && setPicking(undefined)}
          title={picking === "attacker" ? "Choose the attacker" : "Choose the defender"}
          champions={champions}
          onPick={(slug) => (picking === "attacker" ? setAttacker(slug) : setDefender(slug))}
        />
      </DialogContent>
    </Dialog>
  );
}
