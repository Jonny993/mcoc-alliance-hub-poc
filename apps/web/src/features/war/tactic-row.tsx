"use client";

import { Button } from "@mcoc/ui/button";
import { Swords } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { saveTactic } from "./actions";

/** The season tactic or global note of the war, editable inline. */
export function TacticRow({
  planId,
  tactic,
  canEdit,
}: {
  planId: number;
  tactic?: string | undefined;
  canEdit: boolean;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  function submit(formData: FormData) {
    startTransition(async () => {
      const result = await saveTactic({ ok: false }, formData);
      if (result.ok) {
        setError(undefined);
        setEditing(false);
        router.refresh();
      } else {
        setError(result.message);
      }
    });
  }

  if (!tactic && !canEdit) return null;

  return (
    <section
      aria-label="Tactic"
      className="rounded-card border-line bg-surface flex items-center gap-3 border px-4 py-3"
    >
      <Swords aria-hidden className="text-fg-muted size-4 shrink-0" />
      {editing ? (
        <form action={submit} className="flex flex-1 flex-wrap items-center gap-2">
          <input type="hidden" name="planId" value={planId} />
          <label className="sr-only" htmlFor="war-tactic">
            Tactic
          </label>
          <input
            id="war-tactic"
            name="tactic"
            defaultValue={tactic ?? ""}
            maxLength={200}
            autoFocus
            placeholder="e.g. Attack · Queue: 26 attackers with the global"
            className="border-line bg-bg text-small text-fg focus:border-accent-ink h-9 min-w-0 flex-1 rounded-md border px-3 outline-none"
          />
          <Button type="submit" size="sm" variant="primary" disabled={pending}>
            Save
          </Button>
          <Button type="button" size="sm" onClick={() => setEditing(false)}>
            Cancel
          </Button>
          {error && (
            <p role="alert" className="text-small text-danger w-full">
              {error}
            </p>
          )}
        </form>
      ) : (
        <>
          <p className={tactic ? "text-small text-fg flex-1" : "text-small text-fg-muted flex-1"}>
            {tactic ?? "No tactic or global note for this war."}
          </p>
          {canEdit && (
            <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(true)}>
              {tactic ? "Edit" : "Add"}
            </Button>
          )}
        </>
      )}
    </section>
  );
}
