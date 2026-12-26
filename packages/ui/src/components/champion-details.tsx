"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

import { cn } from "../lib/cn";
import { classColor, type ChampionClass } from "./champion-card";
import { Chip } from "./chip";
import { ClassIcon } from "./class-icon";
import { ProgressBar } from "./progress-bar";

export interface DetailsSectionSpec {
  /** Anchor of the section and key of its jump chip. */
  id: string;
  /** Heading of the section and label of its jump chip. */
  title: string;
  /** The body. Nothing (null, undefined, false) hides the section and its chip. */
  content: ReactNode;
}

export interface ChampionDetailsProps {
  championClass: ChampionClass;
  /** The name, as a `DialogTitle` when the details sit in a dialog (it labels the dialog). */
  title: ReactNode;
  /** One line under the name, as a `DialogDescription`: class, rarity, alignment. */
  description?: ReactNode;
  /** Portrait banner. On phone it is the first block of the scrolling area; from tablet it stays on the left. */
  hero?: ReactNode;
  /** Tiles under the portrait (`StatTile`s): max rarity, ascension, and so on. */
  facts?: ReactNode;
  /** Sections in reading order. Sections without content are left out, jump chips included. */
  sections: DetailsSectionSpec[];
  /** Pinned under the scrolling area: previous and next champion. */
  footer?: ReactNode;
  className?: string;
}

const isShown = (content: ReactNode) =>
  content !== null && content !== undefined && content !== false;

/**
 * Details of one champion: a header and a row of jump chips that stay in view, a scrolling body
 * made of sections, and a footer. The chips follow the scroll and jump to a section on tap.
 * Content comes in through props, so the same layout serves the catalog and any later place that
 * shows a champion. Meant to fill a `DialogContent` (or any flex column of fixed height).
 */
export function ChampionDetails({
  championClass,
  title,
  description,
  hero,
  facts,
  sections,
  footer,
  className,
}: ChampionDetailsProps) {
  const shown = sections.filter((section) => isShown(section.content));
  const scroller = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(shown[0]?.id);
  const ids = shown.map((section) => section.id).join("|");

  const update = useCallback(() => {
    const root = scroller.current;
    if (!root) return;
    const list = ids.split("|").filter(Boolean);
    const atEnd = root.scrollTop + root.clientHeight >= root.scrollHeight - 4;
    let current = list[0];
    if (atEnd && root.scrollTop > 0) current = list[list.length - 1];
    else if (root.scrollTop > 0)
      for (const id of list) {
        const element = root.querySelector<HTMLElement>(`[data-section="${id}"]`);
        if (element && element.offsetTop - root.offsetTop <= root.scrollTop + 24) current = id;
      }
    setActive(current);
  }, [ids]);

  useEffect(() => {
    const root = scroller.current;
    if (!root) return;
    let frame = 0;
    const onScroll = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(update);
    };
    update();
    root.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(frame);
      root.removeEventListener("scroll", onScroll);
    };
  }, [update]);

  const jump = (id: string) => {
    const root = scroller.current;
    const element = root?.querySelector<HTMLElement>(`[data-section="${id}"]`);
    if (!root || !element) return;
    const smooth = !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    root.scrollTo({
      top: element.offsetTop - root.offsetTop,
      behavior: smooth ? "smooth" : "auto",
    });
    setActive(id);
  };

  return (
    <div
      data-slot="champion-details"
      data-class={championClass}
      style={{ "--cls": classColor(championClass) } as CSSProperties}
      className={cn("flex min-h-0 flex-1 flex-col", className)}
    >
      <header className="border-line flex shrink-0 items-center gap-3 border-b py-3 pr-14 pl-4 md:px-5">
        <ClassIcon championClass={championClass} size={14} className="rounded-[5px]" />
        <div className="flex min-w-0 flex-col">
          {title}
          {description}
        </div>
      </header>

      {shown.length > 1 && (
        <nav
          aria-label="Sections"
          className="border-line flex shrink-0 [scrollbar-width:none] gap-2 overflow-x-auto border-b px-4 py-2 md:px-5 [&::-webkit-scrollbar]:hidden"
        >
          {shown.map((section) => (
            <Chip
              key={section.id}
              aria-pressed={undefined}
              aria-current={active === section.id}
              onClick={() => jump(section.id)}
            >
              {section.title}
            </Chip>
          ))}
        </nav>
      )}

      <div ref={scroller} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="grid gap-5 p-4 md:grid-cols-[minmax(220px,300px)_1fr] md:p-5">
          {(hero || facts) && (
            <div className="flex flex-col gap-3 md:sticky md:top-0 md:self-start">
              {hero}
              {facts}
            </div>
          )}
          <div className={cn("flex flex-col gap-6", !(hero || facts) && "md:col-span-2")}>
            {shown.map((section) => (
              <section
                key={section.id}
                data-section={section.id}
                aria-labelledby={`details-${section.id}`}
                className="flex scroll-mt-2 flex-col gap-2"
              >
                <h3 id={`details-${section.id}`} className="text-overline text-fg-muted uppercase">
                  {section.title}
                </h3>
                {section.content}
              </section>
            ))}
          </div>
        </div>
      </div>

      {footer}
    </div>
  );
}

const pillTone = {
  default: "border-line bg-surface-2",
  accent: "border-accent-ink bg-accent-soft text-accent-ink font-semibold",
  success: "border-success/50 bg-success/10",
  muted: "border-line bg-transparent text-fg-muted",
} as const;

/** Wrapping list of small labels: abilities, immunities, tags. */
export function DetailsPills({
  items,
  tone = "default",
  label,
}: {
  items: readonly string[];
  tone?: keyof typeof pillTone;
  /** Accessible name of the list. */
  label?: string;
}) {
  if (items.length === 0) return null;
  return (
    <ul aria-label={label} className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <li
          key={item}
          className={cn(
            "rounded-pill text-fg border px-2.5 py-1 text-[13px] leading-4",
            pillTone[tone],
          )}
        >
          {item}
        </li>
      ))}
    </ul>
  );
}

/** Small heading for a group inside a section (for example "Resists" under "Immunities"). */
export function DetailsSubheading({ children }: { children: ReactNode }) {
  return <h4 className="text-caption text-fg-muted mt-2 font-semibold">{children}</h4>;
}

/**
 * Plain text from the wiki: paragraphs, and lines that start with "* " as a bullet list.
 * Returns nothing for empty text.
 */
export function DetailsNote({ text, title }: { text: string | null | undefined; title?: string }) {
  if (!text?.trim()) return null;
  const lines = text
    .split("\n")
    .filter((entry) => entry.trim().length > 0)
    .map((entry) => {
      const depth = /^\*+(?= )/.exec(entry)?.[0].length ?? 0;
      return { depth, text: depth > 0 ? entry.slice(depth + 1) : entry };
    });
  const blocks: { bullets: boolean; lines: typeof lines }[] = [];
  for (const line of lines) {
    const bullets = line.depth > 0;
    const last = blocks.at(-1);
    if (last && last.bullets === bullets) last.lines.push(line);
    else blocks.push({ bullets, lines: [line] });
  }
  return (
    <div className="flex flex-col gap-1.5">
      {title && <h4 className="text-caption text-fg-muted font-semibold">{title}</h4>}
      {blocks.map((block, index) =>
        block.bullets ? (
          <ul key={index} className="text-body text-fg flex flex-col gap-1">
            {block.lines.map((line) => (
              <li
                key={line.text}
                className={cn("list-disc", line.depth > 1 ? "ml-9 list-[circle]" : "ml-5")}
              >
                {line.text}
              </li>
            ))}
          </ul>
        ) : (
          block.lines.map((line) => (
            <p key={line.text} className="text-body text-fg">
              {line.text}
            </p>
          ))
        ),
      )}
    </div>
  );
}

export interface DetailsStat {
  label: string;
  value: number;
  /** Position among the champions that have this stat (1 is the highest), when known. */
  rank?: number | undefined;
  /** How many champions were compared, for "rank of total". */
  total?: number | undefined;
  /** The highest value of the stat, which fills the bar. */
  max: number;
}

/** Base stats, one row each: the name, a bar against the best champion, the value and the rank. */
export function DetailsStats({
  stats,
  championClass,
}: {
  stats: readonly DetailsStat[];
  championClass?: ChampionClass | undefined;
}) {
  if (stats.length === 0) return null;
  return (
    <dl className="grid grid-cols-[minmax(0,6.5rem)_1fr_auto] items-center gap-x-3 gap-y-2.5">
      {stats.map((stat) => (
        <div key={stat.label} className="col-span-3 grid grid-cols-subgrid items-center">
          <dt className="text-control text-fg-muted truncate">{stat.label}</dt>
          <dd className="contents">
            <ProgressBar
              label={stat.label}
              value={stat.value}
              max={stat.max}
              championClass={championClass}
            />
            <span className="text-control text-fg flex items-baseline justify-end gap-1.5 text-right tabular-nums">
              {stat.value.toLocaleString("en-US")}
              {stat.rank !== undefined && (
                <span className="text-caption text-fg-muted w-[4.5rem]">
                  #{stat.rank}
                  {stat.total ? `/${stat.total}` : ""}
                </span>
              )}
            </span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

export interface DetailsRelicEffect {
  name: string;
  description: string;
}

export interface DetailsRelicSpec {
  name: string;
  /** "Statcast" or "Battlecast". */
  type: string;
  /** What the relic does when its Striker is activated. */
  striker?: string | null | undefined;
  innate?: DetailsRelicEffect | null | undefined;
  abilities: readonly DetailsRelicEffect[];
  attributes: readonly DetailsRelicEffect[];
  /** For a Battlecast: the ability and attributes to pick, by name. */
  picks?: readonly string[] | undefined;
  /** The relic art, when the app has it. */
  imageUrl?: string | null | undefined;
}

/** The relic picture, hidden when there is none or it fails to load. */
function RelicArt({ url, small = false }: { url?: string | null | undefined; small?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (!url || failed) return null;
  return (
    <img
      src={url}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
      className={cn("shrink-0 object-contain", small ? "size-8" : "size-14")}
    />
  );
}

function RelicBody({ relic }: { relic: DetailsRelicSpec }) {
  const picks = new Set(relic.picks ?? []);
  const effects = [
    ...(relic.innate ? [{ ...relic.innate, kind: "Innate" }] : []),
    ...relic.abilities.map((effect) => ({ ...effect, kind: "Ability" })),
    ...relic.attributes.map((effect) => ({ ...effect, kind: "Attribute" })),
  ];
  return (
    <div className="flex flex-col gap-2">
      {relic.striker && <p className="text-body text-fg">{relic.striker}</p>}
      <ul className="flex flex-col gap-1.5">
        {effects.map((effect) => (
          <li key={`${effect.kind}-${effect.name}`} className="text-control text-fg">
            <span className="font-semibold">{effect.name}</span>
            {picks.has(effect.name) && (
              <span className="text-caption text-accent ml-1.5 font-semibold">Pick</span>
            )}
            <span className="text-fg-muted"> · {effect.kind}</span>
            {effect.description && <p className="text-fg-muted">{effect.description}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * The recommended relic with its effects, then the alternatives, each a closed row that opens to
 * the same detail. Text only: relic art is never stored.
 */
export function DetailsRelics({ relics }: { relics: readonly DetailsRelicSpec[] }) {
  const [first, ...others] = relics;
  if (!first) return null;
  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-card border-line bg-surface-2 flex flex-col gap-2 border p-3">
        <div className="flex items-center gap-3">
          <RelicArt url={first.imageUrl} />
          <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2">
            <h4 className="text-body-strong text-fg">{first.name}</h4>
            <span className="rounded-pill border-accent text-caption text-fg border px-2 py-0.5">
              Best pick · {first.type}
            </span>
          </div>
        </div>
        <RelicBody relic={first} />
      </div>
      {others.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <DetailsSubheading>Alternatives</DetailsSubheading>
          {others.map((relic) => (
            <details key={relic.name} className="rounded-card border-line group border">
              <summary className="min-h-touch-target text-control text-fg flex cursor-pointer list-none items-center gap-2 px-3 py-2">
                <RelicArt url={relic.imageUrl} small />
                <span className="min-w-0 flex-1 truncate">{relic.name}</span>
                <span className="text-caption text-fg-muted shrink-0">{relic.type}</span>
              </summary>
              <div className="border-line border-t px-3 py-2">
                <RelicBody relic={relic} />
              </div>
            </details>
          ))}
        </div>
      )}
    </div>
  );
}

export interface DetailsSynergySpec {
  name: string;
  description: string;
  partners: readonly string[];
}

/** Synergies: the name, the champions to team with, and the effect of each. */
export function DetailsSynergies({ synergies }: { synergies: readonly DetailsSynergySpec[] }) {
  if (synergies.length === 0) return null;
  return (
    <ul className="flex flex-col gap-2">
      {synergies.map((synergy, index) => (
        <li
          key={`${synergy.name}-${index}`}
          className="rounded-card border-line bg-surface-2 flex flex-col gap-1.5 border p-3"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
            <h4 className="text-body-strong text-fg">{synergy.name}</h4>
            {synergy.partners.length > 0 && (
              <span className="text-caption text-fg-muted">{synergy.partners.join(", ")}</span>
            )}
          </div>
          {synergy.description.split("\n").map((line) => (
            <p key={line} className="text-control text-fg-muted">
              {line}
            </p>
          ))}
        </li>
      ))}
    </ul>
  );
}
