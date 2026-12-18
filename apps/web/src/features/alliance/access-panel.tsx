"use client";

import type { AllianceMember } from "@mcoc/db/schema";
import { Badge } from "@mcoc/ui/badge";
import { Button } from "@mcoc/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@mcoc/ui/dialog";
import { Copy, Link2, Unlink, UserMinus, X } from "lucide-react";
import { useActionState, useState } from "react";

import { inviteLifetimesInDays, inviteStatus } from "@/features/auth/invite-token";

import {
  createInvite,
  linkAccount,
  removeAccount,
  revokeInvite,
  unlinkMember,
  type InviteState,
} from "./access-actions";
import type { ActionState } from "./actions";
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
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="md:w-[min(92vw,480px)]">
        <form action={action} className="flex flex-col gap-4 p-5">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
          {Object.entries(fields).map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
          <Feedback state={state} />
          <div className="flex gap-2">
            <Button type="submit" variant="danger" disabled={pending}>
              {confirmLabel}
            </Button>
            <DialogClose asChild>
              <Button>Cancel</Button>
            </DialogClose>
          </div>
        </form>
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
  const status = inviteStatus(invite);
  return (
    <li className="border-line flex items-center gap-3 border-t px-4 py-2">
      <div className="min-w-0 flex-1">
        <p className="text-small text-fg">Created {dateLabel(invite.createdAt)}</p>
        <p className="text-caption text-fg-muted">
          {status === "valid"
            ? `Valid until ${dateLabel(invite.expiresAt)}`
            : status === "expired"
              ? `Expired ${dateLabel(invite.expiresAt)}`
              : "Revoked"}
        </p>
      </div>
      <Badge tone={status === "valid" ? "accent" : "neutral"}>{status}</Badge>
      {status === "valid" && (
        <>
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
            state={state}
            fields={{ inviteId: invite.id }}
          />
        </>
      )}
    </li>
  );
}

/** Creates invite links (shown once) and lists recent ones. */
export function InvitesPanel({ invites, canEdit }: { invites: InviteRow[]; canEdit: boolean }) {
  const [state, action, pending] = useActionState(createInvite, initialInvite);
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col gap-3">
      <p className="text-body text-fg-muted">
        Share the link with a player (for example on Telegram). They sign in with Discord, Google or
        Telegram and join the alliance. The link is shown only once.
      </p>
      <form action={action} className="flex flex-wrap items-end gap-3 px-4">
        <label className="text-small text-fg-muted flex flex-col gap-1">
          Valid for
          <select name="days" defaultValue={7} disabled={!canEdit} className={inputClass}>
            {inviteLifetimesInDays.map((days) => (
              <option key={days} value={days}>
                {days === 1 ? "1 day" : `${days} days`}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" variant="primary" disabled={!canEdit || pending}>
          <Link2 aria-hidden /> Create invite link
        </Button>
      </form>
      <div className="px-4">
        <Feedback state={state} />
        {state.ok && state.url && (
          <div className="flex items-center gap-2" role="status">
            <input
              readOnly
              aria-label="Invite link"
              value={state.url}
              onFocus={(event) => event.currentTarget.select()}
              className={`${inputClass} flex-1`}
            />
            <Button
              size="icon"
              aria-label="Copy the invite link"
              onClick={async () => {
                await navigator.clipboard.writeText(state.url ?? "");
                setCopied(true);
              }}
            >
              <Copy aria-hidden />
            </Button>
            {copied && <span className="text-caption text-fg-muted">Copied</span>}
          </div>
        )}
      </div>
      {invites.length > 0 && (
        <ul>
          {invites.map((invite) => (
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
  canEdit,
}: {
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
            {linked && (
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
            <Button
              variant="danger"
              size="icon"
              aria-label={`Remove ${account.name} from the alliance`}
              onClick={() => setRemoveOpen(true)}
            >
              <UserMinus aria-hidden />
            </Button>
            <ConfirmDialog
              open={removeOpen}
              onOpenChange={setRemoveOpen}
              title={`Remove ${account.name}?`}
              description="The account leaves the alliance and loses access. The player's member entry stays. They need a new invite to come back."
              confirmLabel="Remove account"
              action={remove}
              pending={removing}
              state={removeState}
              fields={{ accountId: account.id }}
            />
          </>
        )}
      </div>
      {canEdit && !linked && (
        <form action={link} className="flex items-center gap-2">
          <input type="hidden" name="accountId" value={account.id} />
          <select
            name="memberId"
            required
            aria-label={`Member for ${account.name}`}
            defaultValue=""
            className={`${inputClass} flex-1`}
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
  canEdit,
}: {
  accounts: AccountRow[];
  members: AllianceMember[];
  canEdit: boolean;
}) {
  if (accounts.length === 0) {
    return <p className="text-small text-fg-muted px-4 py-3">Nobody has joined yet.</p>;
  }
  const unlinkedMembers = members.filter((member) => !member.userId);
  return (
    <ul>
      {accounts.map((account) => (
        <AccountItem
          key={account.id}
          account={account}
          linked={members.find((member) => member.userId === account.userId)}
          unlinkedMembers={unlinkedMembers}
          canEdit={canEdit}
        />
      ))}
    </ul>
  );
}
