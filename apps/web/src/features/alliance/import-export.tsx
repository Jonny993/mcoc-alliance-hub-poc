"use client";

import { useParams } from "next/navigation";
import { Button } from "@mcoc/ui/button";
import { DialogBody, DialogClose, DialogFooter, DialogForm } from "@mcoc/ui/dialog";
import { Download, Upload } from "lucide-react";
import { useActionState } from "react";

import { importMembers, type ActionState } from "./actions";

const initial: ActionState = { ok: false };

const linkClass =
  "border-line bg-surface-2 text-fg hover:border-accent-ink text-control inline-flex h-10 items-center gap-2 rounded-md border px-4 font-medium";

/** Download the template or a backup, and import many members from a CSV file. */
export function ImportExport({
  allianceId,
  canEdit,
  hasMembers,
  full,
}: {
  allianceId: number;
  canEdit: boolean;
  hasMembers: boolean;
  /** The alliance has every seat taken: nothing can be imported. */
  full: boolean;
}) {
  const { alliance: slug } = useParams<{ alliance: string }>();
  const [state, action, pending] = useActionState(importMembers, initial);
  return (
    <DialogForm action={action}>
      <DialogBody>
        <p className="text-body text-fg-muted">
          Fill the template (Excel or any spreadsheet, saved as CSV) with in-game name, Telegram
          name, battlegroup (1 to 3) and role, then upload it. Names already in the alliance and
          files that do not fit the limits are refused as a whole.
        </p>
        <div className="flex flex-wrap gap-2">
          {/* Plain links to route handlers: the browser downloads the file. */}
          <a href={`/${slug}/admin/template.csv`} download className={linkClass}>
            <Download aria-hidden className="size-[18px]" /> Template (CSV)
          </a>
          {hasMembers && (
            <>
              <a href={`/${slug}/admin/members.csv`} download className={linkClass}>
                <Download aria-hidden className="size-[18px]" /> Export CSV
              </a>
              <a href={`/${slug}/admin/members.json`} download className={linkClass}>
                <Download aria-hidden className="size-[18px]" /> Export JSON
              </a>
            </>
          )}
        </div>
        <input type="hidden" name="allianceId" value={allianceId} />
        <label className="text-small text-fg-muted flex flex-col gap-1">
          CSV file
          <input
            type="file"
            name="file"
            accept=".csv,text/csv"
            required
            disabled={!canEdit || full}
            className="text-small text-fg file:border-line file:bg-surface-2 file:text-fg block w-full file:mr-3 file:h-10 file:rounded-md file:border file:px-4"
          />
        </label>
        {full && (
          <p className="text-small text-fg-muted">
            The alliance is full: remove a member to import more.
          </p>
        )}
      </DialogBody>
      <DialogFooter
        message={
          state.message && (
            <p
              role={state.ok ? "status" : "alert"}
              className={`text-small max-h-32 overflow-y-auto whitespace-pre-line ${state.ok ? "text-fg-muted" : "text-danger"}`}
            >
              {state.message}
            </p>
          )
        }
      >
        <Button type="submit" variant="primary" loading={pending} disabled={!canEdit || full}>
          <Upload aria-hidden /> Import members
        </Button>
        <DialogClose asChild>
          <Button>Close</Button>
        </DialogClose>
      </DialogFooter>
    </DialogForm>
  );
}
