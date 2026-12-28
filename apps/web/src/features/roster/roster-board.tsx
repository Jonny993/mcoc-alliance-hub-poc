"use client";

import { ActionButton } from "@mcoc/ui/action-button";
import { Button } from "@mcoc/ui/button";
import { ChampionCard, championClassLabels } from "@mcoc/ui/champion-card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@mcoc/ui/dropdown-menu";
import { ChevronDown, ImagePlus, ListChecks, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import type { AscensionLimits } from "@/features/game/limits";
import { markBattleDeckTutorialSeen } from "@/features/guide/actions";
import { forgetCard, savedCard } from "@/features/shell/back-navigation";

import { DeleteRosterDialog } from "./delete-roster-dialog";
import type { RosterDeletionPreview } from "./delete-roster";
import { ConfirmRemoveDialog, EntryDialog, ROSTER_CARD, type EntryDraft } from "./entry-dialog";
import { ImportDialog } from "./import/import-dialog";
import { needsVerification } from "./import-merge";
import { formatPrestige } from "./prestige";
import type { ChampionOption, OwnedEntry, RosterCardData } from "./types";
import { VerifyDialog } from "./verify-dialog";

type Editing = ({ kind: "add" } | { kind: "edit"; entry: RosterCardData }) & {
  draft?: EntryDraft | undefined;
};

/** The dialog left open by a link to a relic: the person is coming back to it. */
function reopen(entries: readonly RosterCardData[]): Editing | undefined {
  const saved = savedCard(ROSTER_CARD);
  if (!saved?.data) return undefined;
  const draft = { ...(JSON.parse(saved.data) as EntryDraft), top: saved.top };
  if (draft.entryId === undefined) return { kind: "add", draft };
  const entry = entries.find((item) => item.id === draft.entryId);
  return entry && { kind: "edit", entry, draft };
}

/** Count, "Add" button and the card grid of one roster, with the add / edit / remove dialogs. */
export function RosterBoard({
  memberId,
  entries,
  total,
  champions,
  existing,
  canEdit,
  ascensionLimits,
  tutorial,
  deletion,
}: {
  ascensionLimits: AscensionLimits;
  /** The Battlegrounds Deck tutorial: whether it was already dismissed, and its pictures. */
  tutorial: { seen: boolean; imageUrls: Record<string, string> };
  memberId: number;
  /** Entries to show (after filters), already sorted. */
  entries: RosterCardData[];
  /** Entries in the whole roster. */
  total: number;
  champions: ChampionOption[];
  /** Every entry in the whole roster (not only the filtered ones). */
  existing: OwnedEntry[];
  canEdit: boolean;
  /** Officers and the hub admin: what deleting this roster would remove, with the member name. */
  deletion?: { memberName: string; preview: RosterDeletionPreview } | undefined;
}) {
  const [editing, setEditing] = useState<Editing | undefined>(() =>
    canEdit ? reopen(entries) : undefined,
  );
  useEffect(() => forgetCard(), []);
  const [removing, setRemoving] = useState<RosterCardData | undefined>();
  const [verifying, setVerifying] = useState(false);
  const toVerify = entries.filter(needsVerification);
  const [importing, setImporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const filtered = entries.length !== total;
  // Kept here: the import dialog is created anew every time it opens.
  const [tutorialSeen, setTutorialSeen] = useState(tutorial.seen);

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <p className="text-small text-fg-muted">
          <span className="text-body-strong text-fg">{entries.length}</span>{" "}
          {filtered ? `of ${total} champions` : entries.length === 1 ? "champion" : "champions"}
        </p>
        {canEdit && (
          <div className="flex flex-wrap justify-end gap-2">
            {toVerify.length > 0 && (
              <Button onClick={() => setVerifying(true)}>
                <ListChecks aria-hidden /> Verify {toVerify.length}
              </Button>
            )}
            {deletion && total > 0 && (
              <Button
                variant="danger"
                aria-label="Delete whole roster"
                onClick={() => setDeleting(true)}
              >
                <Trash2 aria-hidden />
              </Button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <ActionButton
                  action="add"
                  label="Add champion(s)"
                  variant="primary"
                  data-tour="roster-add"
                >
                  <ChevronDown aria-hidden />
                </ActionButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => setEditing({ kind: "add" })}>
                  <Pencil aria-hidden size={16} /> Add one by hand
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setImporting(true)}>
                  <ImagePlus aria-hidden size={16} /> Import Battlegrounds Deck screenshots
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </div>

      {total === 0 ? (
        canEdit ? (
          <div className="rounded-card border-line bg-surface flex flex-col items-center gap-3 border p-6 text-center">
            <h2 className="heading text-fg text-lg font-bold">Your roster is empty</h2>
            <p className="text-body text-fg-muted max-w-prose">
              Upload screenshots of your Battlegrounds Deck and the champions are filled in for you.
              Officers use your roster to plan the defense and the war.
            </p>
            <Button variant="primary" size="lg" onClick={() => setImporting(true)}>
              <ImagePlus aria-hidden /> Upload your roster
            </Button>
            <div className="flex flex-wrap justify-center gap-x-4 gap-y-1">
              <Link
                data-back
                href="/guide?topic=roster"
                className="text-small text-accent-ink underline"
              >
                How do I take the screenshots?
              </Link>
              <button
                type="button"
                className="text-small text-accent-ink cursor-pointer underline"
                onClick={() => setEditing({ kind: "add" })}
              >
                Or add one by hand
              </button>
            </div>
          </div>
        ) : (
          <p className="rounded-card border-line bg-surface text-body text-fg-muted border p-4">
            This roster is empty.
          </p>
        )
      ) : entries.length === 0 ? (
        <p className="rounded-card border-line bg-surface text-body text-fg-muted border p-4">
          No champion matches these filters.
        </p>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-3 md:grid-cols-[repeat(auto-fill,minmax(128px,1fr))]">
          {entries.map((entry) => {
            const card = (
              <ChampionCard
                name={entry.name}
                championClass={entry.championClass}
                rarity={`${entry.stars}★`}
                rank={`R${entry.rank}${entry.rankEstimated ? "?" : ""}`}
                ascension={entry.ascension > 0 ? (`A${entry.ascension}` as const) : undefined}
                subtitle={`Sig ${entry.signature}${entry.signatureEstimated ? "?" : ""}`}
                value={`PI ${formatPrestige(entry.prestige)}`}
                imageUrl={entry.portraitUrl}
                fallbackImageUrl={entry.imageUrl}
                className="hover:border-accent-ink transition-colors"
              />
            );
            return (
              <li key={entry.id}>
                {canEdit ? (
                  <button
                    type="button"
                    onClick={() => setEditing({ kind: "edit", entry })}
                    aria-label={`${entry.name}, ${championClassLabels[entry.championClass]}, ${entry.stars} stars, rank ${entry.rank}, signature ${entry.signature}${needsVerification(entry) ? ", to verify" : ""}: edit`}
                    className="rounded-card focus-visible:outline-accent-ink block w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    {card}
                  </button>
                ) : (
                  card
                )}
              </li>
            );
          })}
        </ul>
      )}

      {editing && (
        <EntryDialog
          // A fresh form for every entry and every opening.
          key={editing.kind === "edit" ? `edit-${editing.entry.id}` : "add"}
          memberId={memberId}
          champions={champions}
          existing={existing}
          ascensionLimits={ascensionLimits}
          entry={editing.kind === "edit" ? editing.entry : undefined}
          draft={editing.draft}
          open
          onOpenChange={(open) => !open && setEditing(undefined)}
          onRemove={setRemoving}
        />
      )}
      {verifying && (
        <VerifyDialog
          memberId={memberId}
          entries={toVerify}
          open
          onOpenChange={(open) => !open && setVerifying(false)}
        />
      )}
      {importing && (
        <ImportDialog
          // A fresh dialog every time it opens.
          memberId={memberId}
          champions={champions}
          existing={existing}
          ascensionLimits={ascensionLimits}
          tutorialSeen={tutorialSeen}
          tutorialImageUrls={tutorial.imageUrls}
          onTutorialDone={() => {
            if (tutorialSeen) return;
            setTutorialSeen(true);
            void markBattleDeckTutorialSeen();
          }}
          open
          onOpenChange={(open) => !open && setImporting(false)}
        />
      )}
      {deletion && (
        <DeleteRosterDialog
          memberId={memberId}
          memberName={deletion.memberName}
          preview={deletion.preview}
          open={deleting}
          onOpenChange={setDeleting}
        />
      )}
      <ConfirmRemoveDialog
        memberId={memberId}
        entry={removing}
        onClose={() => setRemoving(undefined)}
      />
    </>
  );
}
