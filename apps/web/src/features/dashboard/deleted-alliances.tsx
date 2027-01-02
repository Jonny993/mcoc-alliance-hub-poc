"use client";

import { Button } from "@mcoc/ui/button";
import { ConfirmDialog } from "@mcoc/ui/confirm-dialog";
import { ListRow } from "@mcoc/ui/list-row";
import { ArchiveRestore } from "lucide-react";
import { useState, useTransition } from "react";

import { restoreAlliance } from "@/features/alliance/actions";
import type { DeletedAlliance } from "@/features/alliance/queries";

const date = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** The deleted alliances, for the hub admin, each with a way to bring it back. */
export function DeletedAlliances({ rows }: { rows: readonly DeletedAlliance[] }) {
  if (rows.length === 0) return null;
  return (
    <section aria-label="Deleted alliances" className="flex flex-col gap-2">
      <h2 className="heading text-fg text-card-heading font-bold">Deleted alliances</h2>
      {/* Each as wide as the card of an active alliance. */}
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {rows.map((row) => (
          <DeletedRow key={row.id} row={row} />
        ))}
      </ul>
    </section>
  );
}

function DeletedRow({ row }: { row: DeletedAlliance }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState<string>();
  const [pending, startTransition] = useTransition();
  const label = row.tag ? `[${row.tag}] ${row.name}` : row.name;

  const restore = () => {
    const data = new FormData();
    data.set("allianceId", String(row.id));
    startTransition(async () => {
      const result = await restoreAlliance({ ok: false }, data);
      setMessage(result.ok ? undefined : result.message);
      if (result.ok) setOpen(false);
    });
  };

  return (
    <>
      <ListRow
        className="rounded-card bg-surface border px-4"
        title={label}
        meta={
          <>
            <span>Deleted {date.format(row.archivedAt)}</span>
            {message && (
              <span role="alert" className="text-danger basis-full">
                {message}
              </span>
            )}
          </>
        }
        trailing={
          <Button
            size="icon"
            aria-label={`Restore ${label}`}
            title={`Restore ${label}`}
            loading={pending}
            onClick={() => setOpen(true)}
          >
            <ArchiveRestore aria-hidden />
          </Button>
        }
      />
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`Restore ${label}?`}
        description="The alliance comes back with its data and the members it had when it was deleted. Its old invite links stay revoked."
        confirmLabel="Restore"
        tone="primary"
        closeOnConfirm={false}
        pending={pending}
        onConfirm={restore}
      />
    </>
  );
}
