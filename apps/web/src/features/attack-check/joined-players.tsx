"use client";

import { Badge } from "@mcoc/ui/badge";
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
  DialogTrigger,
} from "@mcoc/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@mcoc/ui/dropdown-menu";
import { ListRow } from "@mcoc/ui/list-row";
import { AlarmClock, Check, ChevronDown, Clock, Minus, UserCheck } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";

import { remindMissing, setJoined } from "./actions";
import { toRemind, type Answer, type CheckedPlayer } from "./rules";

const reasons = { "no-account": "No account linked", off: "Reminder turned off" } as const;

const answers = [
  { joined: true, label: "Joined", icon: Check },
  { joined: false, label: "Not yet", icon: Clock },
  { joined: null, label: "No answer", icon: Minus },
] as const;

function AnswerBadge({ joined }: { joined: Answer }) {
  if (joined === null) return <Badge>No answer</Badge>;
  return joined ? <Badge tone="accent">Joined</Badge> : <Badge tone="danger">Not yet</Badge>;
}

/** The officer's view of a battlegroup: who joined the attack, who did not, and a reminder. */
export function JoinedPlayers({
  warId,
  label,
  battlegroup,
  players,
  running,
}: {
  warId: number;
  /** "War 3". */
  label: string;
  battlegroup: number;
  players: CheckedPlayer[];
  /** Once the attack is over the answers can only be read. */
  running: boolean;
}) {
  const [current, setAnswer] = useOptimistic(
    players,
    (before, change: { memberId: number; joined: Answer }) =>
      before.map((player) =>
        player.memberId === change.memberId ? { ...player, joined: change.joined } : player,
      ),
  );
  // The order is the one of when the list was opened: a row must not move under the finger.
  const [order, setOrder] = useState(() => players.map((player) => player.memberId));
  const place = (player: CheckedPlayer) => {
    const index = order.indexOf(player.memberId);
    return index < 0 ? order.length : index;
  };
  const list = [...current].sort((a, b) => place(a) - place(b));
  const [saving, startSaving] = useTransition();
  const [sending, startSending] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; message: string }>();
  const joined = list.filter((player) => player.joined === true).length;
  const missing = toRemind(list).length;

  const change = (memberId: number, answer: Answer) =>
    startSaving(async () => {
      setResult(undefined);
      setAnswer({ memberId, joined: answer });
      const saved = await setJoined({ warId, memberId, joined: answer }).catch(() => false);
      if (!saved) setResult({ ok: false, message: "The answer was not saved. Try again." });
    });

  return (
    <Dialog
      onOpenChange={(open) => {
        setResult(undefined);
        if (open) setOrder(players.map((player) => player.memberId));
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" aria-label={`Joined the attack: ${joined} of ${list.length}`}>
          <UserCheck aria-hidden /> <span className="max-md:hidden">Joined</span>
          <span className="tabular-nums">
            {joined}/{list.length}
          </span>
        </Button>
      </DialogTrigger>
      <DialogContent className="md:w-[min(92vw,640px)]">
        <DialogHeader>
          <DialogTitle>
            Joined {joined}/{list.length}
          </DialogTitle>
          <DialogDescription>
            {label} · BG{battlegroup}.{" "}
            {running ? "Tap an answer to change it." : "The attack is over."}
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <div className="border-line rounded-card shrink-0 overflow-hidden border">
            {/* The line under the last rows is the border of the box. */}
            <ul className="-mb-px md:grid md:grid-cols-2">
              {list.map((player) => (
                <ListRow
                  key={player.memberId}
                  className="min-h-14 py-1.5 pr-2 pl-4"
                  title={player.name}
                  meta={player.unreachable && player.joined !== true && reasons[player.unreachable]}
                  trailing={
                    running ? (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            className="px-2"
                            disabled={saving}
                            aria-label={`Change the answer of ${player.name}`}
                          >
                            <AnswerBadge joined={player.joined} />
                            <ChevronDown aria-hidden className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {answers.map(({ joined: value, label: text, icon: Icon }) => (
                            <DropdownMenuItem
                              key={text}
                              disabled={value === player.joined}
                              onSelect={() => change(player.memberId, value)}
                            >
                              <Icon aria-hidden size={16} /> {text}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : (
                      <span className="pr-2">
                        <AnswerBadge joined={player.joined} />
                      </span>
                    )
                  }
                />
              ))}
            </ul>
          </div>
        </DialogBody>
        <DialogFooter
          message={
            result ? (
              <p
                role={result.ok ? "status" : "alert"}
                className={`text-small ${result.ok ? "text-success" : "text-danger"}`}
              >
                {result.message}
              </p>
            ) : running && missing === 0 && joined < list.length ? (
              <p className="text-small text-fg-muted">
                Nobody can be reminded: link the accounts in Members & invites.
              </p>
            ) : undefined
          }
        >
          {running && (
            <Button
              variant="primary"
              loading={sending}
              disabled={missing === 0 || saving}
              onClick={() =>
                startSending(async () => {
                  setResult(
                    await remindMissing({ warId, battlegroup }).catch(() => ({
                      ok: false,
                      message: "It could not be sent. Try again.",
                    })),
                  );
                })
              }
            >
              <AlarmClock aria-hidden /> Remind {missing} now
            </Button>
          )}
          <DialogClose asChild>
            <Button>Close</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
