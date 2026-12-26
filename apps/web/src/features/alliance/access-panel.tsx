"use client";

import type { AllianceMember } from "@mcoc/db/schema";
import { useFreshResult } from "@mcoc/ui/lib/use-fresh-result";
import { Badge } from "@mcoc/ui/badge";
import { ActionButton } from "@mcoc/ui/action-button";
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
import { Copy, Link2, Unlink, UserCheck, UserMinus, Plus, X } from "lucide-react";
import { useActionState, useState } from "react";

import { inviteLifetimesInDays, inviteStatus } from "@/features/auth/invite-token";

import {
  claimPlayer,
  createInvite,
  linkAccount,
  removeAccount,
  revokeInvite,
  unlinkMember,
  type InviteState,
} from "./access-actions";
import { addMember, type ActionState } from "./actions";
import { copyText } from "@/lib/copy-text";
import { MemberFields } from "./member-fields";
import type { AccountRow, InviteRow } from "./queries";

const initial: ActionState = { ok: false };
const initialInvite: InviteState = { ok: false };

const inputClass =
  "border-line bg-bg text-small text-fg focus:border-accent-ink h-10 min-w-0 rounded-md border px-3 outline-none disabled:opacity-45";

function dateLabel(date: Date): string {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(date);
}

function Feedback({ state }: { state: ActionState }) {
  if (!state.message || state.ok) return null;
  return (
    <p role="alert" className="text-small text-danger">
      {state.message}
    </p>
  );
}

/** Confirmation modal for an action that cannot be undone. */
function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  action,
  pending,
  state,
  fields,
  confirmVariant = "danger",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  action: (formData: FormData) => void;
  pending: boolean;
  state: ActionState;
  fields: Record<string, string | number>;
  confirmVariant?: "danger" | "primary";
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="md:w-[min(92vw,480px)]">
        <DialogForm action={action}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>
          <DialogBody>
            {Object.entries(fields).map(([name, value]) => (
              <input key={name} type="hidden" name={name} value={value} />
            ))}
            <DialogDescription>{description}</DialogDescription>
          </DialogBody>
          <DialogFooter message={<Feedback state={state} />}>
            <Button type="submit" variant={confirmVariant} loading={pending}>
              {confirmLabel}
            </Button>
            <DialogClose asChild>
              <Button>Cancel</Button>
            </DialogClose>
          </DialogFooter>
        </DialogForm>
      </DialogContent>
    </Dialog>
  );
}

function InviteItem({ invite }: { invite: InviteRow }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(
    async (previous: ActionState, formData: FormData) => {
      const result = await revokeInvite(previous, formData);
      if (result.ok) setOpen(false);
      return result;
    },
    initial,
  );
  const shown = useFreshResult(state, open, initial);
  return (
    <li className="border-line flex items-center gap-3 border-t px-4 py-2">
      <div className="min-w-0 flex-1">
        <p className="text-small text-fg truncate">
          {invite.memberName ? `${invite.memberName} · ` : ""}Created {dateLabel(invite.createdAt)}
        </p>
        <p className="text-caption text-fg-muted">Valid until {dateLabel(invite.expiresAt)}</p>
      </div>
      <Button
        variant="danger"
        size="icon"
        aria-label={`Revoke the invite created ${dateLabel(invite.createdAt)}`}
        onClick={() => setOpen(true)}
      >
        <X aria-hidden />
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Revoke this invite?"
        description="The link stops working at once. People who already joined with it stay in the alliance."
        confirmLabel="Revoke invite"
        action={action}
        pending={pending}
        state={shown}
        fields={{ inviteId: invite.id }}
      />
    </li>
  );
}

/** A new invite link, with its copy button. */
function InviteUrl({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center gap-2" role="status">
      <input
        readOnly
        aria-label="Invite link"
        value={url}
        onFocus={(event) => event.currentTarget.select()}
        className={`${inputClass} flex-1`}
      />
      <Button
        size="icon"
        aria-label="Copy the invite link"
        onClick={async (event) => {
          const field = event.currentTarget.parentElement?.querySelector("input");
          const done = await copyText(url);
          setCopied(done);
          // Nothing could be copied: leave the link selected, to copy by hand.
          if (!done) field?.select();
        }}
      >
        <Copy aria-hidden />
      </Button>
      {copied && <span className="text-caption text-fg-muted">Copied</span>}
    </div>
  );
}

function LifetimeSelect({ disabled }: { disabled?: boolean }) {
  return (
    <label className="text-small text-fg-muted flex flex-col gap-1">
      Valid for
      <select name="days" defaultValue={7} disabled={disabled} className={inputClass}>
        {inviteLifetimesInDays.map((days) => (
          <option key={days} value={days}>
            {days === 1 ? "1 day" : `${days} days`}
          </option>
        ))}
      </select>
    </label>
  );
}

/** The invite button of a player's row: whoever accepts the link is that player. */
export function PlayerInvite({ memberId, name }: { memberId: number; name: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        size="icon"
        aria-label={`Invite ${name}`}
        title={`Invite ${name}`}
        onClick={() => setOpen(true)}
      >
        <Link2 aria-hidden />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent keepFocusOnDialog className="md:w-[min(92vw,480px)]">
          <InviteForm
            title={`Invite ${name}`}
            description={`Send this link only to ${name}: whoever accepts it becomes that player. It works once, and a new link replaces the previous one. It is shown only once.`}
            memberId={memberId}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Mounted with the dialog, so a link already shown is gone when it opens again. */
function InviteForm({
  title,
  description,
  memberId,
}: {
  title: string;
  description: string;
  memberId?: number;
}) {
  const [state, action, pending] = useActionState(createInvite, initialInvite);
  return (
    <DialogForm action={action}>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      <DialogBody>
        {memberId !== undefined && <input type="hidden" name="memberId" value={memberId} />}
        <LifetimeSelect />
        {state.ok && state.url && <InviteUrl url={state.url} />}
      </DialogBody>
      <DialogFooter message={<Feedback state={state} />}>
        <Button type="submit" variant="primary" loading={pending}>
          <Link2 aria-hidden /> Create link
        </Button>
        <DialogClose asChild>
          <Button>Close</Button>
        </DialogClose>
      </DialogFooter>
    </DialogForm>
  );
}

/** For the hub admin who plays but is linked to no player yet: links their own account. */
export function PlayerClaim({ memberId, name }: { memberId: number; name: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(
    async (previous: ActionState, formData: FormData) => {
      const result = await claimPlayer(previous, formData);
      if (result.ok) setOpen(false);
      return result;
    },
    initial,
  );
  const shown = useFreshResult(state, open, initial);
  return (
    <>
      <Button aria-label="This is me" title="This is me" onClick={() => setOpen(true)}>
        <UserCheck aria-hidden />
        <span className="hidden md:inline">This is me</span>
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`Are you ${name}?`}
        description="Your account is linked to this player, and you are shown by the in-game name."
        confirmLabel="This is me"
        confirmVariant="primary"
        action={action}
        pending={pending}
        state={shown}
        fields={{ memberId }}
      />
    </>
  );
}

/** Takes the account off a player, after a confirmation. */
export function PlayerUnlink({ memberId, name }: { memberId: number; name: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(
    async (previous: ActionState, formData: FormData) => {
      const result = await unlinkMember(previous, formData);
      if (result.ok) setOpen(false);
      return result;
    },
    initial,
  );
  const shown = useFreshResult(state, open, initial);
  return (
    <>
      <Button
        size="icon"
        aria-label={`Unlink the account of ${name}`}
        title={`Unlink the account of ${name}`}
        onClick={() => setOpen(true)}
      >
        <Unlink aria-hidden />
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`Unlink ${name}?`}
        description="The account loses access to the alliance until it is linked again. It goes back to the waiting list in Invites."
        confirmLabel="Unlink account"
        action={action}
        pending={pending}
        state={shown}
        fields={{ memberId }}
      />
    </>
  );
}

/** "New player" for an account that has no entry yet: creates it, already linked. */
function NewPlayer({ account, allianceId }: { account: AccountRow; allianceId: number }) {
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
      <ActionButton action="add" label="New player" onClick={() => setOpen(true)} />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="md:w-[min(92vw,560px)]">
          <DialogForm action={action}>
            <DialogHeader>
              <DialogTitle>New player for {account.name}</DialogTitle>
              <DialogDescription>
                Adds the player to the alliance, already linked to this account.
              </DialogDescription>
            </DialogHeader>
            <DialogBody>
              <input type="hidden" name="allianceId" value={allianceId} />
              <input type="hidden" name="accountId" value={account.id} />
              <MemberFields defaultName={account.name} disabled={false} />
            </DialogBody>
            <DialogFooter message={!shown.ok && <Feedback state={shown} />}>
              <Button type="submit" variant="primary" loading={pending}>
                <Plus aria-hidden /> Add player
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

/** A general invite link, made in a modal, and the links that still work. */
export function InvitesPanel({ invites }: { invites: InviteRow[] }) {
  const [open, setOpen] = useState(false);
  const active = invites.filter((invite) => !invite.used && inviteStatus(invite) === "valid");
  return (
    <div className="flex flex-col gap-3">
      <p className="text-body text-fg-muted px-4">
        For a player who is not in the list yet. To invite a listed player, use the link button on
        their row in Players.
      </p>
      <div className="px-4 pb-4">
        <Button variant="primary" onClick={() => setOpen(true)}>
          <Link2 aria-hidden /> Create invite link
        </Button>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent keepFocusOnDialog className="md:w-[min(92vw,480px)]">
          <InviteForm
            title="Invite link"
            description="Whoever opens it signs in and joins the waiting list: you then link them to a player. It is shown only once."
          />
        </DialogContent>
      </Dialog>
      {active.length > 0 && (
        <ul>
          {active.map((invite) => (
            <InviteItem key={invite.id} invite={invite} />
          ))}
        </ul>
      )}
    </div>
  );
}

function AccountItem({
  account,
  linked,
  unlinkedMembers,
  allianceId,
  canEdit,
  locked,
}: {
  locked: boolean;
  allianceId: number;
  account: AccountRow;
  linked: AllianceMember | undefined;
  unlinkedMembers: AllianceMember[];
  canEdit: boolean;
}) {
  const [removeOpen, setRemoveOpen] = useState(false);
  const [linkState, link, linking] = useActionState(linkAccount, initial);
  const [unlinkState, unlink, unlinking] = useActionState(unlinkMember, initial);
  const [removeState, remove, removing] = useActionState(
    async (previous: ActionState, formData: FormData) => {
      const result = await removeAccount(previous, formData);
      if (result.ok) setRemoveOpen(false);
      return result;
    },
    initial,
  );
  const removeShown = useFreshResult(removeState, removeOpen, initial);
  return (
    <li className="border-line flex flex-col gap-2 border-t px-4 py-2">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-body-strong text-fg truncate">{account.name}</p>
          <p className="text-caption text-fg-muted">
            {account.providers.join(", ") || "account"} · joined {dateLabel(account.joinedAt)}
          </p>
        </div>
        {linked ? <Badge tone="outline">{linked.inGameName}</Badge> : <Badge>not linked</Badge>}
        {canEdit && (
          <>
            {linked && !locked && (
              <form action={unlink}>
                <input type="hidden" name="memberId" value={linked.id} />
                <Button
                  type="submit"
                  size="icon"
                  aria-label={`Unlink ${account.name} from ${linked.inGameName}`}
                  disabled={unlinking}
                >
                  <Unlink aria-hidden />
                </Button>
              </form>
            )}
            {!locked && (
              <Button
                variant="danger"
                size="icon"
                aria-label={`Remove ${account.name} from the alliance`}
                onClick={() => setRemoveOpen(true)}
              >
                <UserMinus aria-hidden />
              </Button>
            )}
            <ConfirmDialog
              open={removeOpen}
              onOpenChange={setRemoveOpen}
              title={`Remove ${account.name}?`}
              description="The account leaves the alliance and loses access. The player's member entry stays. They need a new invite to come back."
              confirmLabel="Remove account"
              action={remove}
              pending={removing}
              state={removeShown}
              fields={{ accountId: account.id }}
            />
          </>
        )}
      </div>
      {canEdit && !linked && (
        <form action={link} className="flex flex-wrap items-center gap-2 md:flex-nowrap">
          <input type="hidden" name="accountId" value={account.id} />
          <select
            name="memberId"
            required
            aria-label={`Member for ${account.name}`}
            defaultValue=""
            className={`${inputClass} w-full md:w-auto md:flex-1`}
          >
            <option value="" disabled>
              Link to a member…
            </option>
            {unlinkedMembers.map((member) => (
              <option key={member.id} value={member.id}>
                {member.inGameName} (BG {member.battlegroup})
              </option>
            ))}
          </select>
          <Button type="submit" disabled={linking || unlinkedMembers.length === 0}>
            Link
          </Button>
          <NewPlayer account={account} allianceId={allianceId} />
        </form>
      )}
      <Feedback state={linkState} />
      <Feedback state={unlinkState} />
    </li>
  );
}

/** Accounts that joined by invite, and the manual link to the member entered by the admin. */
export function AccountsPanel({
  accounts,
  members,
  allianceId,
  canEdit,
  lockedIds,
}: {
  allianceId: number;
  accounts: AccountRow[];
  members: AllianceMember[];
  canEdit: boolean;
  /** Officers whose role and account this viewer cannot touch. */
  lockedIds: number[];
}) {
  if (accounts.length === 0) {
    return <p className="text-small text-fg-muted px-4 pb-4">Nobody is waiting to be linked.</p>;
  }
  const unlinkedMembers = members.filter(
    (member) => !member.userId && !lockedIds.includes(member.id),
  );
  return (
    <ul>
      {accounts.map((account) => (
        <AccountItem
          key={account.id}
          account={account}
          linked={members.find((member) => member.userId === account.userId)}
          locked={members.some(
            (member) => member.userId === account.userId && lockedIds.includes(member.id),
          )}
          unlinkedMembers={unlinkedMembers}
          allianceId={allianceId}
          canEdit={canEdit}
        />
      ))}
    </ul>
  );
}
