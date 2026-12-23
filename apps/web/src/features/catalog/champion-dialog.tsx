"use client";

import { Button } from "@mcoc/ui/button";
import { cn } from "@mcoc/ui/lib/cn";

import { actionButtonClass } from "@/features/shared/action-link";
import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { championClassLabels, championInitials, classColor } from "@mcoc/ui/champion-card";
import { ClassIcon } from "@mcoc/ui/class-icon";
import { ChampionPortrait } from "@mcoc/ui/champion-portrait";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@mcoc/ui/dialog";

import { championSections } from "./groups";
import type { ChampionDetail } from "./queries";

export interface Neighbour {
  name: string;
  href: string;
}

function Section({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-overline text-fg-muted uppercase">{title}</h3>
      <ul className="flex flex-wrap gap-1.5">
        {items.map((item) => (
          <li
            key={item}
            className="rounded-pill border-line bg-surface-2 text-fg border px-2.5 py-1 text-[13px] leading-4"
          >
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Champion detail in a dialog driven by the URL (`?champion=<slug>`), so a champion can be
 * linked and the back button closes it. Previous / next follow the current filtered list.
 */
export function ChampionDialog({
  champion,
  portraitUrl,
  closeHref,
  previous,
  next,
}: {
  champion: ChampionDetail;
  /** Our own copy of the portrait; the source-site image is the fallback. */
  portraitUrl: string;
  closeHref: string;
  previous?: Neighbour | undefined;
  next?: Neighbour | undefined;
}) {
  const router = useRouter();
  const sections = championSections(champion.tags, champion.abilities);
  const cls = championClassLabels[champion.championClass];
  const facts = [
    cls,
    champion.maxRarity ? `up to ${champion.maxRarity}★` : undefined,
    ...sections.alignment,
    sections.size ? `Size ${sections.size}` : undefined,
  ].filter(Boolean);

  return (
    <Dialog
      open
      onOpenChange={(open) => !open && router.push(closeHref as Route, { scroll: false })}
    >
      <DialogContent
        style={{ "--cls": classColor(champion.championClass) } as React.CSSProperties}
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        <header className="border-line flex items-center gap-3 border-b py-3 pr-14 pl-4 md:px-5">
          <ClassIcon championClass={champion.championClass} size={14} className="rounded-[5px]" />
          <div className="flex min-w-0 flex-col">
            <DialogTitle className="truncate">{champion.name}</DialogTitle>
            <DialogDescription>{facts.join(" · ")}</DialogDescription>
          </div>
        </header>

        <div className="grid flex-1 gap-5 overflow-y-auto p-4 md:grid-cols-[minmax(220px,300px)_1fr] md:p-5">
          <div className="flex flex-col gap-3">
            <div
              className="rounded-card border-line relative flex aspect-square items-center justify-center overflow-hidden border"
              style={{
                background:
                  "radial-gradient(circle at 50% 35%, color-mix(in srgb, var(--cls) 30%, var(--surface)) 0%, var(--bg) 75%)",
              }}
            >
              <span
                aria-hidden
                className="heading text-[64px] leading-none font-bold text-[var(--cls)] normal-case"
              >
                {championInitials(champion.name)}
              </span>
              <ChampionPortrait
                src={portraitUrl}
                fallbackSrc={champion.imageUrl}
                alt={`${champion.name} portrait`}
                className="absolute inset-0 size-full object-contain"
              />
            </div>
            <Button
              asChild
              variant="ghost"
              size="sm"
              className={cn(actionButtonClass, "self-start")}
            >
              <a href={champion.sourceUrl} target="_blank" rel="noopener noreferrer">
                Abilities and stats on the MCOC Wiki
                <ExternalLink aria-hidden className="size-3.5" />
              </a>
            </Button>
          </div>

          <div className="flex flex-col gap-5">
            <Section title="Playstyle" items={sections.playstyle} />
            <Section title="Abilities" items={sections.abilities} />
            <Section title="Immunities" items={sections.immunities} />
            <Section title="Resistances" items={sections.resistances} />
            <Section title="Tags" items={sections.tags} />
            {sections.abilities.length + sections.tags.length + sections.playstyle.length === 0 && (
              <p className="text-body text-fg-muted">
                The wiki lists no abilities or tags for this champion yet.
              </p>
            )}
            <p className="text-caption text-fg-muted">
              From the Marvel Contest of Champions Wiki (CC BY-SA). Portrait © Kabam and Marvel.
            </p>
          </div>
        </div>

        <nav
          aria-label="Other champions"
          className="border-line flex items-center justify-between gap-3 border-t px-2 py-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] md:px-3"
        >
          {previous ? (
            <Link
              href={previous.href as Route}
              scroll={false}
              replace
              className="min-h-touch-target text-control text-fg hover:bg-surface-2 inline-flex min-w-0 items-center gap-1 rounded-md px-2"
            >
              <ChevronLeft aria-hidden className="size-4 shrink-0" />
              <span className="truncate">{previous.name}</span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link
              href={next.href as Route}
              scroll={false}
              replace
              className="min-h-touch-target text-control text-fg hover:bg-surface-2 inline-flex min-w-0 items-center gap-1 rounded-md px-2"
            >
              <span className="truncate">{next.name}</span>
              <ChevronRight aria-hidden className="size-4 shrink-0" />
            </Link>
          )}
        </nav>
      </DialogContent>
    </Dialog>
  );
}
