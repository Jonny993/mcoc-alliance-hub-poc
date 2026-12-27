"use client";

import { Button } from "@mcoc/ui/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@mcoc/ui/dialog";
import { Notice } from "@mcoc/ui/notice";
import { SegmentedControl } from "@mcoc/ui/tabs";
import { BellRing, Check, Send } from "lucide-react";
import { useState, useTransition } from "react";

import { sendPlan, type SendResult } from "./actions";
import type { PlanKind } from "./kinds";
import { isComplete, minutesToResend, planTitle, timeAgo } from "./messages";
import type { PlanGroupSummary } from "./plans";

const people = (count: number) => `${count} ${count === 1 ? "player" : "players"}`;

const words = {
  "war-plan": {
    title: "Notify the attack plan",
    missing: "Nodes without a player",
    task: "how many fights they have",
  },
  "defense-plan": {
    title: "Notify the defense",
    missing: "Empty nodes",
    task: "how many defenders to place",
  },
} satisfies Record<PlanKind, object>;

/**
 * The officer's button to tell the players about a plan, finished or not: says who receives it
 * and asks before sending.
 */
export function NotifyPlan(props: {
  kind: PlanKind;
  /** Id of the war, or of the season for a defense. */
  id: number;
  /** "War 3" or "Season 72". */
  label: string;
  /** The battlegroup on screen. */
  battlegroup: number;
  groups: PlanGroupSummary[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" aria-label="Notify the players" onClick={() => setOpen(true)}>
        <BellRing aria-hidden /> <span className="max-md:hidden">Notify</span>
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="md:w-[min(92vw,480px)]">
          {/* Mounted with the dialog, so it always starts from the battlegroup on screen. */}
          <NotifyForm {...props} />
        </DialogContent>
      </Dialog>
    </>
  );
}

function NotifyForm({ kind, id, label, battlegroup, groups }: Parameters<typeof NotifyPlan>[0]) {
  const [target, setTarget] = useState(String(battlegroup));
  const [result, setResult] = useState<SendResult>();
  const [pending, startTransition] = useTransition();
  const [now] = useState(() => new Date());
  const text = words[kind];

  const chosen = groups.filter((g) => target === "all" || String(g.battlegroup) === target);
  const sum = (pick: (group: PlanGroupSummary) => number) =>
    chosen.reduce((total, group) => total + pick(group), 0);
  const count = sum((group) => group.people);
  const withoutAccount = sum((group) => group.withoutAccount);
  const off = sum((group) => group.off);
  const unfinished = chosen.filter((group) => !isComplete(group.filled));
  const sent = chosen.filter((group) => group.lastSent !== null);
  const waits = chosen.map((group) =>
    group.lastSent ? minutesToResend(group.lastSent.at, now) : 0,
  );
  // With all three, the ones sent a moment ago are skipped.
  const wait = Math.min(...waits);

  if (result?.ok) {
    return (
      <>
        <DialogHeader>
          <DialogTitle>{text.title}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <p role="status" className="text-body text-success flex items-center gap-2">
            <Check aria-hidden className="size-5 shrink-0" /> {result.message}
          </p>
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="primary">Close</Button>
          </DialogClose>
        </DialogFooter>
      </>
    );
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{text.title}</DialogTitle>
        <DialogDescription>
          {label}. Each player reads {text.task} and opens their map with a tap.
        </DialogDescription>
      </DialogHeader>
      <DialogBody>
        <SegmentedControl
          label="Who to notify"
          value={target}
          onValueChange={setTarget}
          items={[
            { value: String(battlegroup), label: `BG${battlegroup}` },
            { value: "all", label: "All BGs" },
          ]}
        />
        <dl className="border-line divide-line text-small divide-y rounded-md border [&>div]:flex [&>div]:justify-between [&>div]:gap-3 [&>div]:px-3 [&>div]:py-2">
          <div>
            <dt className="text-fg-muted">They read</dt>
            <dd className="text-fg text-right font-semibold">
              {[
                ...new Set(
                  chosen.map((group) =>
                    planTitle({
                      kind,
                      filled: group.filled,
                      sentBefore: group.lastSent !== null,
                    }),
                  ),
                ),
              ].map((title) => (
                <span key={title} className="block">
                  {title}
                </span>
              ))}
            </dd>
          </div>
          <div>
            <dt className="text-fg-muted">Receive it</dt>
            <dd className="text-fg font-semibold tabular-nums">{people(count)}</dd>
          </div>
          <div>
            <dt className="text-fg-muted">No account linked</dt>
            <dd className="text-fg tabular-nums">{withoutAccount}</dd>
          </div>
          <div>
            <dt className="text-fg-muted">Chose not to receive it</dt>
            <dd className="text-fg tabular-nums">{off}</dd>
          </div>
          <div>
            <dt className="text-fg-muted">Last sent</dt>
            <dd className="text-fg text-right">
              {sent.length === 0
                ? "Never"
                : sent.map((group) => (
                    <span key={group.battlegroup} className="block">
                      {target === "all" && `BG${group.battlegroup} · `}
                      {timeAgo(group.lastSent!.at, now)}
                      {group.lastSent!.by && ` by ${group.lastSent!.by}`}
                    </span>
                  ))}
            </dd>
          </div>
        </dl>
        {unfinished.length > 0 && (
          <Notice className="text-small p-3">
            Not complete yet: you can send it anyway. {text.missing}:{" "}
            {unfinished.map((group) => `BG${group.battlegroup} ${50 - group.filled}`).join(", ")}.
          </Notice>
        )}
      </DialogBody>
      <DialogFooter
        message={
          result ? (
            <p role="alert" className="text-small text-danger">
              {result.message}
            </p>
          ) : count === 0 ? (
            <p className="text-small text-fg-muted">
              Nobody can receive it: link the accounts in Members & invites.
            </p>
          ) : wait > 0 ? (
            <p className="text-small text-fg-muted">
              Sent a moment ago: you can send it again in {wait} min.
            </p>
          ) : undefined
        }
      >
        <Button
          variant="primary"
          loading={pending}
          disabled={count === 0 || wait > 0}
          onClick={() =>
            startTransition(async () => {
              setResult(
                await sendPlan({
                  kind,
                  id,
                  battlegroups: chosen.map((group) => group.battlegroup as 1 | 2 | 3),
                }).catch(() => ({ ok: false, message: "It could not be sent. Try again." })),
              );
            })
          }
        >
          <Send aria-hidden /> Send to {people(count)}
        </Button>
        <DialogClose asChild>
          <Button>Cancel</Button>
        </DialogClose>
      </DialogFooter>
    </>
  );
}
