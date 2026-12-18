"use client";

import {
  BATTLEGROUPS,
  MEMBERS_PER_BATTLEGROUP,
  memberRoles,
  type AllianceMember,
} from "@mcoc/db/schema";
import { Badge } from "@mcoc/ui/badge";
import { Button } from "@mcoc/ui/button";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useActionState, useState } from "react";

import {
  addMember,
  createAlliance,
  removeMember,
  setMemberRole,
  updateMember,
  type ActionState,
} from "./actions";
import { roleLabels } from "./schema";

const initial: ActionState = { ok: false };

const inputClass =
  "border-line bg-bg text-small text-fg focus:border-accent-ink h-10 w-full min-w-0 rounded-md border px-3 outline-none disabled:opacity-45";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="text-small text-fg-muted flex min-w-0 flex-col gap-1">
      {label}
      {children}
    </label>
  );
}

function Feedback({ state }: { state: ActionState }) {
  if (!state.message) return null;
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={state.ok ? "text-small text-fg-muted" : "text-small text-danger"}
    >
      {state.message}
    </p>
  );
}

export function CreateAllianceForm({ canEdit }: { canEdit: boolean }) {
  const [state, action, pending] = useActionState(createAlliance, initial);
  return (
    <form action={action} className="flex flex-col gap-3">
      <Field label="Alliance name">
        <input name="name" required maxLength={40} disabled={!canEdit} className={inputClass} />
      </Field>
      <Feedback state={state} />
      <Button type="submit" variant="primary" disabled={!canEdit || pending} className="self-start">
        Create alliance
      </Button>
    </form>
  );
}

function MemberFields({
  member,
  defaultBattlegroup,
  disabled,
  onBattlegroupChange,
}: {
  member?: AllianceMember | undefined;
  defaultBattlegroup?: number | undefined;
  disabled: boolean;
  onBattlegroupChange?: ((battlegroup: number) => void) | undefined;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      <Field label="In-game name">
        <input
          name="inGameName"
          required
          maxLength={40}
          defaultValue={member?.inGameName}
          disabled={disabled}
          className={inputClass}
        />
      </Field>
      <Field label="Telegram name">
        <input
          name="telegramName"
          maxLength={40}
          defaultValue={member?.telegramName ?? ""}
          placeholder="@handle"
          disabled={disabled}
          className={inputClass}
        />
      </Field>
      <Field label="Battlegroup">
        <select
          name="battlegroup"
          defaultValue={member?.battlegroup ?? defaultBattlegroup ?? 1}
          onChange={(event) => onBattlegroupChange?.(Number(event.target.value))}
          disabled={disabled}
          className={inputClass}
        >
          {BATTLEGROUPS.map((bg) => (
            <option key={bg} value={bg}>
              BG {bg}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Role">
        <select
          name="role"
          defaultValue={member?.role ?? "member"}
          disabled={disabled}
          className={inputClass}
        >
          {memberRoles.map((role) => (
            <option key={role} value={role}>
              {roleLabels[role]}
            </option>
          ))}
        </select>
      </Field>
    </div>
  );
}

export function AddMemberForm({
  allianceId,
  battlegroup,
  canEdit,
}: {
  allianceId: number;
  battlegroup: number;
  canEdit: boolean;
}) {
  const [state, action, pending] = useActionState(addMember, initial);
  return (
    <form action={action} key={state.savedAt} className="flex flex-col gap-3">
      <input type="hidden" name="allianceId" value={allianceId} />
      <MemberFields defaultBattlegroup={battlegroup} disabled={!canEdit} />
      <Feedback state={state} />
      <Button type="submit" variant="primary" disabled={!canEdit || pending} className="self-start">
        <Plus aria-hidden /> Add member
      </Button>
    </form>
  );
}

export function MemberRow({
  member,
  members,
  canEdit,
}: {
  member: AllianceMember;
  /** Every member of the alliance, to offer a swap when the target battlegroup is full. */
  members: AllianceMember[];
  canEdit: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [targetGroup, setTargetGroup] = useState<number>(member.battlegroup);
  const targetMembers = members.filter(
    (other) => other.battlegroup === targetGroup && other.id !== member.id,
  );
  const needsSwap =
    targetGroup !== member.battlegroup && targetMembers.length >= MEMBERS_PER_BATTLEGROUP;
  const [saveState, save, saving] = useActionState(
    async (previous: ActionState, formData: FormData) => {
      const result = await updateMember(previous, formData);
      if (result.ok) setEditing(false);
      return result;
    },
    initial,
  );
  const [removeState, remove, removing] = useActionState(removeMember, initial);
  const [roleState, changeRole, changingRole] = useActionState(setMemberRole, initial);

  if (editing) {
    return (
      <li className="border-line flex flex-col gap-3 border-t px-4 py-3">
        <form action={save} className="flex flex-col gap-3">
          <input type="hidden" name="memberId" value={member.id} />
          <MemberFields member={member} disabled={false} onBattlegroupChange={setTargetGroup} />
          {needsSwap && (
            <Field label={`Battlegroup ${targetGroup} is full. Swap ${member.inGameName} with:`}>
              <select name="swapWith" required defaultValue="" className={inputClass}>
                <option value="" disabled>
                  Choose a member
                </option>
                {targetMembers.map((other) => (
                  <option key={other.id} value={other.id}>
                    {other.inGameName}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <Feedback state={saveState} />
          <div className="flex gap-2">
            <Button type="submit" variant="primary" size="sm" disabled={saving}>
              Save
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setEditing(false);
                setTargetGroup(member.battlegroup);
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className="border-line flex items-center gap-3 border-t px-4 py-2">
      <div className="min-w-0 flex-1">
        <p className="text-body-strong text-fg truncate">{member.inGameName}</p>
        <p className="text-small text-fg-muted truncate">
          {member.telegramName ? `@${member.telegramName}` : "No Telegram name"}
        </p>
        <Feedback state={removeState} />
        <Feedback state={roleState} />
      </div>
      <div className="flex w-[4.5rem] shrink-0 justify-end">
        {member.role !== "member" && <Badge tone="outline">{roleLabels[member.role]}</Badge>}
      </div>
      {canEdit && (
        <div className="flex items-center gap-1">
          <div className="flex w-[6.5rem] shrink-0 justify-end">
            {member.role !== "admin" && (
              <form action={changeRole}>
                <input type="hidden" name="memberId" value={member.id} />
                <input
                  type="hidden"
                  name="role"
                  value={member.role === "officer" ? "member" : "officer"}
                />
                <Button type="submit" variant="ghost" size="sm" disabled={changingRole}>
                  {member.role === "officer" ? "Make member" : "Make officer"}
                </Button>
              </form>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Edit ${member.inGameName}`}
            onClick={() => setEditing(true)}
          >
            <Pencil aria-hidden />
          </Button>
          <form action={remove}>
            <input type="hidden" name="memberId" value={member.id} />
            <Button
              type="submit"
              variant="danger"
              size="icon"
              aria-label={`Remove ${member.inGameName}`}
              disabled={removing}
            >
              <Trash2 aria-hidden />
            </Button>
          </form>
        </div>
      )}
    </li>
  );
}
