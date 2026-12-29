"use client";

import { MEMBERS_PER_BATTLEGROUP, type AllianceMember } from "@mcoc/db/schema";
import { useFreshResult } from "@mcoc/ui/lib/use-fresh-result";
import { cn } from "@mcoc/ui/lib/cn";
import { Badge } from "@mcoc/ui/badge";
import { Button } from "@mcoc/ui/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogForm,
  DialogHeader,
  DialogTitle,
} from "@mcoc/ui/dialog";
import { Input, NativeSelect } from "@mcoc/ui/input";
import { RowActions } from "@mcoc/ui/row-actions";
import {
  CirclePlus,
  ChevronDown,
  Copy,
  Link2,
  Pencil,
  Plus,
  ShieldCheck,
  ShieldOff,
  Trash2,
  Unlink,
  UserCheck,
  Users,
} from "lucide-react";
import Link from "next/link";
import type { Route } from "next";
import { startTransition, useActionState, useState } from "react";

import {
  addMember,
  createAlliance,
  removeMember,
  setMemberRole,
  updateMember,
  type ActionState,
} from "./actions";
import { CopyPlayersDialog, type CopyDestination } from "./copy-dialog";
import {
  PlayerClaimDialog,
  PlayerInviteDialog,
  PlayerSamePersonDialog,
  PlayerUnlinkDialog,
  type SamePersonChoice,
} from "./access-panel";
import { Field, MemberFields } from "./member-fields";
import { roleLabels } from "./schema";

const initial: ActionState = { ok: false };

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

/** Body and actions of the dialog that adds an alliance. */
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
    <DialogForm action={action}>
      <DialogBody>
        <Field label="Alliance name">
          <Input name="name" required maxLength={40} disabled={!canEdit} />
        </Field>
        <Field label="Tag">
          <Input name="tag" required maxLength={10} disabled={!canEdit} />
        </Field>
      </DialogBody>
      <DialogFooter message={<Feedback state={state} />}>
        <Button type="submit" variant="primary" loading={pending} disabled={!canEdit}>
          Create alliance
        </Button>
        <DialogClose asChild>
          <Button>Cancel</Button>
        </DialogClose>
      </DialogFooter>
    </DialogForm>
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
  const shown = useFreshResult(state, open, initial);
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
        <CirclePlus aria-hidden />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="md:w-[min(92vw,560px)]">
          <DialogForm action={action}>
            <DialogHeader>
              <DialogTitle>Add to battlegroup {battlegroup}</DialogTitle>
              <DialogDescription>The new member joins battlegroup {battlegroup}.</DialogDescription>
            </DialogHeader>
            <DialogBody>
              <input type="hidden" name="allianceId" value={allianceId} />
              <MemberFields
                defaultBattlegroup={battlegroup}
                lockBattlegroup
                focusName
                disabled={false}
              />
            </DialogBody>
            <DialogFooter message={!shown.ok && <Feedback state={shown} />}>
              <Button type="submit" variant="primary" loading={pending}>
                <Plus aria-hidden /> Add member
              </Button>
              <DialogClose asChild>
                <Button>Cancel</Button>
              </DialogClose>
            </DialogFooter>
          </DialogForm>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** The players of one person that share a battlegroup: one block, which folds to a single line. */
export function PersonGroup({
  color,
  count,
  children,
}: {
  color: string;
  count: number;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(true);
  return (
    <li className="border-line bg-surface-2 border-t" style={{ borderLeft: `4px solid ${color}` }}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="text-caption text-fg-muted flex h-8 w-full items-center gap-2 px-3 text-left"
      >
        <Users aria-hidden className="size-4" />
        <span>One person · {count} players</span>
        <ChevronDown
          aria-hidden
          className={cn("ml-auto size-4 transition-transform", !open && "-rotate-90")}
        />
      </button>
      {open && <ul>{children}</ul>}
    </li>
  );
}

/** Another player of the same person, when it is not in the same block. */
export interface PersonSibling {
  id: number;
  name: string;
  battlegroup: number;
}

export function MemberRow({
  member,
  members,
  canEdit,
  locked = false,
  canClaim = false,
  copyDestinations = [],
  color,
  siblings = [],
  samePersonChoices = [],
  path,
  inBlock = false,
}: {
  /** The color of the person when they play several players, as in Settings. */
  color?: string | undefined;
  /** The other players of the same person in another battlegroup. */
  siblings?: PersonSibling[];
  /** The accounts this player could be linked to, when it has none. */
  samePersonChoices?: SamePersonChoice[];
  /** Address of the Members page, for the link to a player in another battlegroup. */
  path?: string | undefined;
  /** Inside a `PersonGroup`: the block already shows the color and the link. */
  inBlock?: boolean;
  member: AllianceMember;
  /** Their role, account and place in the alliance are not for this viewer to take away. */
  locked?: boolean;
  /** Every member of the alliance, to offer a swap when the target battlegroup is full. */
  members: AllianceMember[];
  canEdit: boolean;
  /** The viewer is linked to no player yet and may say that this one is them. */
  canClaim?: boolean;
  /** Where the hub admin may copy this player; empty for everybody else. */
  copyDestinations?: readonly CopyDestination[];
}) {
  const [editing, setEditing] = useState(false);
  const [copying, setCopying] = useState(false);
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
  const saveShown = useFreshResult(saveState, editing, initial);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [account, setAccount] = useState<"claim" | "invite" | "unlink" | "same">();
  const closeAccount = (open: boolean) => !open && setAccount(undefined);
  const [removeState, remove, removing] = useActionState(
    async (previous: ActionState, formData: FormData) => {
      const result = await removeMember(previous, formData);
      if (result.ok) setConfirmOpen(false);
      return result;
    },
    initial,
  );
  const removeShown = useFreshResult(removeState, confirmOpen, initial);
  const [roleState, changeRole, changingRole] = useActionState(setMemberRole, initial);

  return (
    <li
      id={`member-${member.id}`}
      className="border-line relative flex min-h-16 items-center gap-x-3 border-t px-4 py-2"
    >
      {canEdit && !member.userId && (
        <span aria-hidden className="bg-danger absolute inset-y-0 left-0 w-1" />
      )}
      {color && siblings.length > 0 && !inBlock && (
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 w-1"
          style={{ backgroundColor: color }}
        />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="text-body-strong text-fg truncate">{member.inGameName}</p>
          {member.role !== "member" && (
            <Badge tone="outline" className="shrink-0">
              {roleLabels[member.role]}
            </Badge>
          )}
        </div>
        {canEdit && (
          <p
            className={cn(
              "text-small truncate font-medium",
              member.userId ? "text-success" : "text-danger",
            )}
          >
            {member.userId ? "Linked" : "Not linked"}
            {siblings.map((other) => (
              <Link
                key={other.id}
                href={`${path ?? ""}?bg=${other.battlegroup}#member-${other.id}` as Route}
                className="text-fg-muted hover:text-accent-ink ml-2 font-normal"
              >
                = {other.name} · BG{other.battlegroup} ›
              </Link>
            ))}
          </p>
        )}
        <Feedback state={roleState} />
      </div>
      {canEdit && (
        <div className="ml-auto flex items-center gap-1">
          <RowActions
            name={member.inGameName}
            menuOnly
            pending={changingRole}
            actions={[
              ...(!member.userId && canClaim
                ? [
                    {
                      label: "This is me",
                      menuLabel: "This is me",
                      text: "This is me",
                      icon: UserCheck,
                      onSelect: () => setAccount("claim"),
                    },
                  ]
                : []),
              ...(!member.userId && !locked
                ? [
                    {
                      label: `Invite ${member.inGameName}`,
                      menuLabel: "Invite",
                      icon: Link2,
                      onSelect: () => setAccount("invite"),
                    },
                  ]
                : []),
              ...(!member.userId && !locked && samePersonChoices.length > 0
                ? [
                    {
                      label: `${member.inGameName} is the same person as another player`,
                      menuLabel: "Same person as…",
                      icon: Users,
                      onSelect: () => setAccount("same"),
                    },
                  ]
                : []),
              ...(member.userId && !locked
                ? [
                    {
                      label: `Unlink the account of ${member.inGameName}`,
                      menuLabel: "Unlink account",
                      icon: Unlink,
                      onSelect: () => setAccount("unlink"),
                    },
                  ]
                : []),
              {
                label: `Edit ${member.inGameName}`,
                menuLabel: "Edit",
                icon: Pencil,
                onSelect: () => setEditing(true),
              },
              ...(locked
                ? []
                : [
                    {
                      label: `${member.role === "officer" ? "Make member" : "Make officer"}: ${member.inGameName}`,
                      menuLabel: member.role === "officer" ? "Make member" : "Make officer",
                      icon: member.role === "officer" ? ShieldOff : ShieldCheck,
                      onSelect: () => {
                        const data = new FormData();
                        data.set("memberId", String(member.id));
                        data.set("role", member.role === "officer" ? "member" : "officer");
                        startTransition(() => changeRole(data));
                      },
                    },
                  ]),
              ...(copyDestinations.length > 0
                ? [
                    {
                      label: `Copy ${member.inGameName} to another alliance`,
                      menuLabel: "Copy to another alliance",
                      icon: Copy,
                      onSelect: () => setCopying(true),
                    },
                  ]
                : []),
              ...(locked
                ? []
                : [
                    {
                      label: `Remove ${member.inGameName}`,
                      menuLabel: "Remove",
                      icon: Trash2,
                      destructive: true,
                      onSelect: () => setConfirmOpen(true),
                    },
                  ]),
            ]}
          />
        </div>
      )}
      {copyDestinations.length > 0 && (
        <CopyPlayersDialog
          open={copying}
          onOpenChange={setCopying}
          members={[member]}
          destinations={copyDestinations}
          initialIds={[member.id]}
        />
      )}
      <PlayerClaimDialog
        memberId={member.id}
        name={member.inGameName}
        open={account === "claim"}
        onOpenChange={closeAccount}
      />
      <PlayerInviteDialog
        memberId={member.id}
        name={member.inGameName}
        open={account === "invite"}
        onOpenChange={closeAccount}
      />
      <PlayerSamePersonDialog
        memberId={member.id}
        name={member.inGameName}
        choices={samePersonChoices}
        open={account === "same"}
        onOpenChange={closeAccount}
      />
      <PlayerUnlinkDialog
        memberId={member.id}
        name={member.inGameName}
        open={account === "unlink"}
        onOpenChange={closeAccount}
      />
      {canEdit && !locked && (
        <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <DialogContent className="md:w-[min(92vw,480px)]">
            <DialogForm action={remove}>
              <DialogHeader>
                <DialogTitle>Remove {member.inGameName}?</DialogTitle>
              </DialogHeader>
              <DialogBody>
                <input type="hidden" name="memberId" value={member.id} />
                <DialogDescription>
                  {member.inGameName} leaves the alliance and loses their place in battlegroup{" "}
                  {member.battlegroup} and in the current defense. War fights already planned stay.
                </DialogDescription>
              </DialogBody>
              <DialogFooter message={<Feedback state={removeShown} />}>
                <Button type="submit" variant="danger" loading={removing}>
                  Remove member
                </Button>
                <DialogClose asChild>
                  <Button>Cancel</Button>
                </DialogClose>
              </DialogFooter>
            </DialogForm>
          </DialogContent>
        </Dialog>
      )}
      <Dialog
        open={editing}
        onOpenChange={(open) => {
          setEditing(open);
          if (!open) setTargetGroup(member.battlegroup);
        }}
      >
        <DialogContent keepFocusOnDialog className="md:w-[min(92vw,560px)]">
          <DialogForm action={save}>
            <DialogHeader>
              <DialogTitle>Edit {member.inGameName}</DialogTitle>
              <DialogDescription>
                Change the names, battlegroup or role. If the new battlegroup is full, swap places
                with one of its members.
              </DialogDescription>
            </DialogHeader>
            <DialogBody>
              <input type="hidden" name="memberId" value={member.id} />
              <MemberFields
                member={member}
                disabled={false}
                lockRole={locked}
                onBattlegroupChange={setTargetGroup}
              />
              {needsSwap && (
                <Field
                  label={`Battlegroup ${targetGroup} is full. Swap ${member.inGameName} with:`}
                >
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
            </DialogBody>
            <DialogFooter message={!saveShown.ok && <Feedback state={saveShown} />}>
              <Button type="submit" variant="primary" loading={saving}>
                Save
              </Button>
              <DialogClose asChild>
                <Button>Cancel</Button>
              </DialogClose>
            </DialogFooter>
          </DialogForm>
        </DialogContent>
      </Dialog>
    </li>
  );
}
