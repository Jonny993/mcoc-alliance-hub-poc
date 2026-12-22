"use client";

import {
  BATTLEGROUPS,
  MEMBERS_PER_BATTLEGROUP,
  memberRoles,
  type AllianceMember,
} from "@mcoc/db/schema";
import { Badge } from "@mcoc/ui/badge";
import { Button } from "@mcoc/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@mcoc/ui/dialog";
import { Input, NativeSelect } from "@mcoc/ui/input";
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

export function CreateAllianceForm({
  canEdit,
  onCreated,
}: {
  canEdit: boolean;
  onCreated?: () => void;
}) {
  const [state, action, pending] = useActionState(
    async (previous: ActionState, formData: FormData) => {
      const result = await createAlliance(previous, formData);
      if (result.ok) onCreated?.();
      return result;
    },
    initial,
  );
  return (
    <form action={action} className="flex flex-col gap-3">
      <Field label="Alliance name">
        <Input name="name" required maxLength={40} disabled={!canEdit} />
      </Field>
      <Field label="Tag (optional)">
        <Input name="tag" maxLength={10} disabled={!canEdit} />
      </Field>
      <Feedback state={state} />
      <Button
        type="submit"
        variant="primary"
        loading={pending}
        disabled={!canEdit}
        className="self-start"
      >
        Create alliance
      </Button>
    </form>
  );
}

function MemberFields({
  member,
  defaultBattlegroup,
  disabled,
  lockBattlegroup = false,
  onBattlegroupChange,
}: {
  member?: AllianceMember | undefined;
  defaultBattlegroup?: number | undefined;
  disabled: boolean;
  /** Show the battlegroup as fixed text instead of a choice (it is still submitted). */
  lockBattlegroup?: boolean;
  onBattlegroupChange?: ((battlegroup: number) => void) | undefined;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      <Field label="In-game name">
        <Input
          name="inGameName"
          required
          maxLength={40}
          defaultValue={member?.inGameName}
          disabled={disabled}
        />
      </Field>
      <Field label="Telegram name">
        <Input
          name="telegramName"
          maxLength={40}
          defaultValue={member?.telegramName ?? ""}
          placeholder="@handle"
          disabled={disabled}
        />
      </Field>
      {lockBattlegroup ? (
        <Field label="Battlegroup">
          <input type="hidden" name="battlegroup" value={defaultBattlegroup} />
          <Input
            readOnly
            tabIndex={-1}
            value={`BG ${defaultBattlegroup}`}
            aria-label="Battlegroup"
            className="bg-surface-2 cursor-not-allowed"
          />
        </Field>
      ) : (
        <Field label="Battlegroup">
          <NativeSelect
            name="battlegroup"
            defaultValue={member?.battlegroup ?? defaultBattlegroup ?? 1}
            onChange={(event) => onBattlegroupChange?.(Number(event.target.value))}
            disabled={disabled}
          >
            {BATTLEGROUPS.map((bg) => (
              <option key={bg} value={bg}>
                BG {bg}
              </option>
            ))}
          </NativeSelect>
        </Field>
      )}
      <Field label="Role">
        <NativeSelect name="role" defaultValue={member?.role ?? "member"} disabled={disabled}>
          {memberRoles.map((role) => (
            <option key={role} value={role}>
              {roleLabels[role]}
            </option>
          ))}
        </NativeSelect>
      </Field>
    </div>
  );
}

/**
 * The "+" of a battlegroup: opens a dialog to add a member to that group. Disabled when the group
 * (or the alliance) is full, or when editing is off.
 */
export function AddMemberDialog({
  allianceId,
  battlegroup,
  canAdd,
  reason,
}: {
  allianceId: number;
  battlegroup: number;
  canAdd: boolean;
  /** Why adding is not possible, shown as the button tooltip. */
  reason?: string | undefined;
}) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(
    async (previous: ActionState, formData: FormData) => {
      const result = await addMember(previous, formData);
      if (result.ok) setOpen(false);
      return result;
    },
    initial,
  );
  return (
    <>
      <Button
        variant="secondary"
        size="icon"
        aria-label={`Add a member to battlegroup ${battlegroup}`}
        title={canAdd ? `Add a member to battlegroup ${battlegroup}` : reason}
        disabled={!canAdd}
        onClick={(event) => {
          // The button sits in an accordion header: do not toggle the accordion.
          event.preventDefault();
          setOpen(true);
        }}
      >
        <Plus aria-hidden />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="md:w-[min(92vw,560px)]">
          <form action={action} className="flex flex-col gap-4 p-5">
            <DialogTitle>Add to battlegroup {battlegroup}</DialogTitle>
            <DialogDescription>The new member joins battlegroup {battlegroup}.</DialogDescription>
            <input type="hidden" name="allianceId" value={allianceId} />
            <MemberFields defaultBattlegroup={battlegroup} lockBattlegroup disabled={false} />
            {!state.ok && <Feedback state={state} />}
            <div className="flex gap-2">
              <Button type="submit" variant="primary" loading={pending}>
                <Plus aria-hidden /> Add member
              </Button>
              <DialogClose asChild>
                <Button>Cancel</Button>
              </DialogClose>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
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
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [removeState, remove, removing] = useActionState(
    async (previous: ActionState, formData: FormData) => {
      const result = await removeMember(previous, formData);
      if (result.ok) setConfirmOpen(false);
      return result;
    },
    initial,
  );
  const [roleState, changeRole, changingRole] = useActionState(setMemberRole, initial);

  return (
    <li className="border-line flex items-center gap-3 border-t px-4 py-2">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="text-body-strong text-fg truncate">{member.inGameName}</p>
          {member.role !== "member" && (
            <Badge tone="outline" className="shrink-0 md:hidden">
              {roleLabels[member.role]}
            </Badge>
          )}
        </div>
        <p className="text-small text-fg-muted truncate">
          {member.telegramName ? `@${member.telegramName}` : "No Telegram name"}
        </p>
        <Feedback state={roleState} />
      </div>
      {/* Tablet and up: role in a fixed column so every row lines up. */}
      <div className="hidden w-20 shrink-0 md:flex">
        {member.role !== "member" && <Badge tone="outline">{roleLabels[member.role]}</Badge>}
      </div>
      {canEdit && (
        <div className="flex items-center gap-1">
          {/* Phone: change the role in the edit modal; the shortcut needs the room of a tablet. */}
          <div className="hidden w-28 shrink-0 md:flex">
            <form action={changeRole} className="w-full">
              <input type="hidden" name="memberId" value={member.id} />
              <input
                type="hidden"
                name="role"
                value={member.role === "officer" ? "member" : "officer"}
              />
              <Button
                type="submit"
                variant="ghost"
                size="sm"
                loading={changingRole}
                className="w-full"
              >
                {member.role === "officer" ? "Make member" : "Make officer"}
              </Button>
            </form>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Edit ${member.inGameName}`}
            onClick={() => setEditing(true)}
          >
            <Pencil aria-hidden />
          </Button>
          <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
            <DialogTrigger asChild>
              <Button variant="danger" size="icon" aria-label={`Remove ${member.inGameName}`}>
                <Trash2 aria-hidden />
              </Button>
            </DialogTrigger>
            <DialogContent className="md:w-[min(92vw,480px)]">
              <div className="flex flex-col gap-4 p-5">
                <DialogTitle>Remove {member.inGameName}?</DialogTitle>
                <DialogDescription>
                  {member.inGameName} leaves the alliance and loses their place in battlegroup{" "}
                  {member.battlegroup}. This cannot be undone.
                </DialogDescription>
                <Feedback state={removeState} />
                <form action={remove} className="flex gap-2">
                  <input type="hidden" name="memberId" value={member.id} />
                  <Button type="submit" variant="danger" loading={removing}>
                    Remove member
                  </Button>
                  <DialogClose asChild>
                    <Button>Cancel</Button>
                  </DialogClose>
                </form>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      )}
      <Dialog
        open={editing}
        onOpenChange={(open) => {
          setEditing(open);
          if (!open) setTargetGroup(member.battlegroup);
        }}
      >
        <DialogContent className="md:w-[min(92vw,560px)]">
          <form action={save} className="flex flex-col gap-4 p-5">
            <DialogTitle>Edit {member.inGameName}</DialogTitle>
            <DialogDescription>
              Change the names, battlegroup or role. If the new battlegroup is full, swap places
              with one of its members.
            </DialogDescription>
            <input type="hidden" name="memberId" value={member.id} />
            <MemberFields member={member} disabled={false} onBattlegroupChange={setTargetGroup} />
            {needsSwap && (
              <Field label={`Battlegroup ${targetGroup} is full. Swap ${member.inGameName} with:`}>
                <NativeSelect name="swapWith" required defaultValue="">
                  <option value="" disabled>
                    Choose a member
                  </option>
                  {targetMembers.map((other) => (
                    <option key={other.id} value={other.id}>
                      {other.inGameName}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
            )}
            {!saveState.ok && <Feedback state={saveState} />}
            <div className="flex gap-2">
              <Button type="submit" variant="primary" loading={saving}>
                Save
              </Button>
              <DialogClose asChild>
                <Button>Cancel</Button>
              </DialogClose>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </li>
  );
}
