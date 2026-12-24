"use client";

import {
  BATTLEGROUPS,
  MEMBERS_PER_BATTLEGROUP,
  type AllianceMember,
  type Battlegroup,
} from "@mcoc/db/schema";
import { Badge } from "@mcoc/ui/badge";
import { Button } from "@mcoc/ui/button";
import { FormDialog } from "@mcoc/ui/form-dialog";
import { NativeSelect } from "@mcoc/ui/input";
import { ListRow } from "@mcoc/ui/list-row";
import { UserPlus } from "lucide-react";
import { useState, useTransition, type FormEvent } from "react";

import { restoreMember } from "./actions";
import { Field } from "./member-fields";
import type { DisabledMemberRow } from "./queries";
import { roleLabels } from "./schema";

const date = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** The removed players, for the hub admin, each with what was kept and a way to bring them back. */
export function DisabledMembers({
  rows,
  members,
}: {
  rows: readonly DisabledMemberRow[];
  /** The members of the alliance now, to show the room in each battlegroup and offer a swap. */
  members: readonly AllianceMember[];
}) {
  if (rows.length === 0) {
    return <p className="text-small text-fg-muted px-4 py-3">Nobody has been removed.</p>;
  }
  return (
    <ul className="[&>li:last-child]:border-b-0">
      {rows.map((row) => (
        <DisabledRow key={row.id} row={row} members={members} />
      ))}
    </ul>
  );
}

function DisabledRow({
  row,
  members,
}: {
  row: DisabledMemberRow;
  members: readonly AllianceMember[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <ListRow
        className="px-4"
        title={row.inGameName}
        meta={
          <>
            <Badge tone="danger">Disabled</Badge>
            <span>
              Was in BG{row.battlegroup} · {roleLabels[row.role]}
            </span>
            <span className="basis-full">
              {row.telegramName ? `@${row.telegramName}` : "No Telegram name"} ·{" "}
              {row.accountName ? `Account: ${row.accountName}` : "No account"} · {row.rosterSize}{" "}
              {row.rosterSize === 1 ? "champion" : "champions"}
            </span>
            <span className="basis-full">
              Removed {date.format(row.disabledAt)}
              {row.disabledByName ? ` by ${row.disabledByName}` : ""}
            </span>
          </>
        }
        trailing={
          <Button
            size="icon"
            aria-label={`Re-enable ${row.inGameName}`}
            title={`Re-enable ${row.inGameName}`}
            onClick={() => setOpen(true)}
          >
            <UserPlus aria-hidden />
          </Button>
        }
      />
      <RestoreDialog row={row} members={members} open={open} onClose={() => setOpen(false)} />
    </>
  );
}

function RestoreDialog({
  row,
  members,
  open,
  onClose,
}: {
  row: DisabledMemberRow;
  members: readonly AllianceMember[];
  open: boolean;
  onClose: () => void;
}) {
  const [battlegroup, setBattlegroup] = useState(row.battlegroup as Battlegroup);
  const [message, setMessage] = useState<string>();
  const [pending, startTransition] = useTransition();
  const inGroup = (bg: number) => members.filter((member) => member.battlegroup === bg);
  const full = inGroup(battlegroup).length >= MEMBERS_PER_BATTLEGROUP;

  const close = () => {
    setBattlegroup(row.battlegroup as Battlegroup);
    setMessage(undefined);
    onClose();
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await restoreMember({ ok: false }, data);
      if (result.ok) close();
      else setMessage(result.message);
    });
  };

  return (
    <FormDialog
      open={open}
      onClose={close}
      title={`Re-enable ${row.inGameName}?`}
      description={`${row.inGameName} comes back as a member, with their roster and account. No new invite is needed.`}
      submitLabel="Re-enable"
      pending={pending}
      onSubmit={submit}
      feedback={
        message && (
          <p role="alert" className="text-small text-danger">
            {message}
          </p>
        )
      }
    >
      <input type="hidden" name="memberId" value={row.id} />
      <Field label="Battlegroup">
        <NativeSelect
          name="battlegroup"
          value={battlegroup}
          onChange={(event) => setBattlegroup(Number(event.target.value) as Battlegroup)}
        >
          {BATTLEGROUPS.map((bg) => (
            <option key={bg} value={bg}>
              BG{bg} · {inGroup(bg).length}/{MEMBERS_PER_BATTLEGROUP}
            </option>
          ))}
        </NativeSelect>
      </Field>
      {full && (
        <Field label={`BG${battlegroup} is full. Who leaves the alliance in their place?`}>
          <NativeSelect key={battlegroup} name="swapWith" required defaultValue="">
            <option value="" disabled>
              Choose a member
            </option>
            {inGroup(battlegroup).map((member) => (
              <option key={member.id} value={member.id}>
                {member.inGameName}
              </option>
            ))}
          </NativeSelect>
        </Field>
      )}
    </FormDialog>
  );
}
