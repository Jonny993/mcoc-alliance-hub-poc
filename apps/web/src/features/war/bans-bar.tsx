"use client";

import { Button } from "@mcoc/ui/button";
import { Ban, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { saveBans } from "./actions";
import { ChampionAvatar } from "./champion-avatar";
import { ChampionPicker } from "./champion-picker";
import type { ChampionRef } from "./queries";

const MAX_BANS = 6;

/** The bans of the war, valid for all three battlegroups. */
export function BansBar({
  planId,
  planName,
  bans,
  champions,
  canEdit,
}: {
  planId: number;
  planName: string;
  bans: string[];
  champions: ChampionRef[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const bySlug = new Map(champions.map((champion) => [champion.slug, champion]));
  const [picking, setPicking] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  function update(next: string[]) {
    startTransition(async () => {
      const result = await saveBans(planId, next);
      if (result.ok) {
        setError(undefined);
        router.refresh();
      } else setError(result.message);
    });
  }

  return (
    <section
      aria-label="Bans"
      aria-busy={pending}
      className="rounded-card border-line bg-surface flex flex-wrap items-center gap-3 border px-4 py-3"
    >
      <h2 className="text-small text-danger flex items-center gap-1.5 font-semibold">
        <Ban aria-hidden className="size-4" />
        Bans {planName}
      </h2>
      <span className="text-caption text-fg-muted">All battlegroups</span>
      <ul className="flex flex-wrap items-center gap-2">
        {bans.length === 0 && <li className="text-small text-fg-muted">No bans yet</li>}
        {bans.map((slug) => {
          const champion = bySlug.get(slug);
          return (
            <li key={slug} className="relative">
              <ChampionAvatar champion={champion} size={44} label={champion?.name ?? slug} />
              {canEdit && (
                <button
                  type="button"
                  onClick={() => update(bans.filter((ban) => ban !== slug))}
                  aria-label={`Remove ${champion?.name ?? slug} from the bans`}
                  className="rounded-pill border-line bg-surface text-fg-muted hover:text-danger absolute -top-1 -right-1 inline-flex size-5 items-center justify-center border"
                >
                  <X aria-hidden className="size-3" />
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {canEdit && bans.length < MAX_BANS && (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => setPicking(true)}
          disabled={pending}
        >
          Add ban
        </Button>
      )}
      {error && (
        <p role="alert" className="text-small text-danger w-full">
          {error}
        </p>
      )}
      <ChampionPicker
        open={picking}
        onOpenChange={setPicking}
        title="Ban a champion"
        allowNone={false}
        champions={champions.filter((champion) => !bans.includes(champion.slug))}
        onPick={(slug) => slug && update([...bans, slug])}
      />
    </section>
  );
}
