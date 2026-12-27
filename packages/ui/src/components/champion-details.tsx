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
import { ChampionAvatar } from "./champion-avatar";
import { classColor, type ChampionClass } from "./champion-card";
import { Chip } from "./chip";
import { HintPopover } from "./hint-popover";
import { ClassIcon } from "./class-icon";

export interface DetailsSectionSpec {
  /** Anchor of the section and key of its jump chip. */
  id: string;
  /** Heading of the section (and of its jump chip, unless `chip` is given). */
  title: string;
  /** A shorter label for the jump chip. */
  chip?: string;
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
  const chips = useRef<HTMLElement>(null);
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

  // Keep the chip of the section in view: the bar follows the page, sideways only.
  useEffect(() => {
    const bar = chips.current;
    const chip = bar?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!bar || !chip || bar.scrollWidth <= bar.clientWidth) return;
    const barBox = bar.getBoundingClientRect();
    const chipBox = chip.getBoundingClientRect();
    const left = chipBox.left - barBox.left + bar.scrollLeft;
    if (chipBox.left < barBox.left + 16 || chipBox.right > barBox.right - 16) {
      const smooth = !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      bar.scrollTo({
        left: left - (bar.clientWidth - chipBox.width) / 2,
        behavior: smooth ? "smooth" : "auto",
      });
    }
  }, [active]);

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
      <header className="border-line flex shrink-0 items-center gap-3 border-b py-3 pr-14 pl-4 max-md:pt-[calc(env(safe-area-inset-top)+0.75rem)] md:px-5">
        <ClassIcon championClass={championClass} size={14} className="rounded-[5px]" />
        <div className="flex min-w-0 flex-col">
          {title}
          {description}
        </div>
      </header>

      {shown.length > 1 && (
        <nav
          ref={chips}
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
              {section.chip ?? section.title}
            </Chip>
          ))}
        </nav>
      )}

      <div ref={scroller} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-5 p-4 md:grid-cols-[minmax(0,180px)_minmax(0,1fr)] md:p-5 lg:grid-cols-[minmax(0,240px)_minmax(0,1fr)]">
          {(hero || facts) && (
            <div className="flex items-stretch gap-3 md:sticky md:top-0 md:flex-col md:self-start">
              {hero && <div className="flex w-36 shrink-0 flex-col md:block md:w-auto">{hero}</div>}
              {facts && (
                <div className="flex min-w-0 flex-1 flex-col justify-center md:block md:flex-none">
                  {facts}
                </div>
              )}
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

export type DetailsTone = "top" | "good" | "mid" | "low" | "bad";

/** Colour of a rank tier, best to worst, as mcoc.gg draws it. */
const toneColor: Record<DetailsTone, string> = {
  top: "#abff00",
  good: "#fffc00",
  mid: "#e7ae02",
  low: "#ff8d07",
  bad: "#e22a2a",
};

export interface DetailsStat {
  label: string;
  value: number;
  /** Position among the champions that have this stat (1 is the highest), when known. */
  rank?: number | undefined;
  /** How full the bar is, 0 to 1. */
  fill: number;
  /** Colour tier of the bar and the rank badge. */
  tone: DetailsTone;
  /** Shown in the badge in place of the rank, for example "+35". */
  badge?: string | undefined;
  /** Picture in front of the name (white on transparent). */
  iconUrl?: string | undefined;
}

/** A white icon on a small dark chip, so it reads on every theme. */
function IconChip({
  url,
  className,
  championClass,
  tint,
}: {
  url: string | undefined | null;
  className?: string;
  championClass?: ChampionClass | undefined;
  /** A fixed gradient and border (the stat focus colours) instead of the class colour. */
  tint?: FocusTint | undefined;
}) {
  const [failed, setFailed] = useState(false);
  if (!url || failed) return null;
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-md",
        tint && "border",
        className,
      )}
      style={
        tint
          ? { background: `linear-gradient(${tint.from}, ${tint.to})`, borderColor: tint.to }
          : {
              background: `color-mix(in srgb, ${championClass ? classColor(championClass) : "#4a5170"} 30%, #0b0e1a)`,
            }
      }
    >
      <img src={url} alt="" loading="lazy" onError={() => setFailed(true)} className="size-3/4" />
    </span>
  );
}

/** Seven segments, filled from the left by `fill`: the bar mcoc.gg uses for each stat. */
function SegmentBar({ fill, tone, label }: { fill: number; tone: DetailsTone; label: string }) {
  const percent = Math.round(Math.min(1, Math.max(0, fill)) * 100);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className="bg-surface-2 h-2.5 overflow-hidden"
      style={{
        maskImage:
          "repeating-linear-gradient(90deg, #000 0, #000 calc(100% / 7 - 3px), transparent calc(100% / 7 - 3px), transparent calc(100% / 7))",
        transform: "skewX(-20deg)",
      }}
    >
      <span
        className="block h-full"
        style={{ width: `${percent}%`, background: toneColor[tone] }}
      />
    </div>
  );
}

/**
 * Base stats as mcoc.gg lays them out: icon and name, a segmented bar and a coloured badge with
 * the rank (or a fixed value such as the towers rating). The bar and the badge share the tier.
 */
export function DetailsStats({
  stats,
  championClass,
}: {
  stats: readonly DetailsStat[];
  championClass?: ChampionClass | undefined;
}) {
  if (stats.length === 0) return null;
  return (
    <ul className="border-line divide-line rounded-card divide-y overflow-hidden border">
      {stats.map((stat) => (
        <li
          key={stat.label}
          className="grid min-h-11 grid-cols-[1.75rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-3 py-2 sm:grid-cols-[1.75rem_minmax(0,9rem)_1fr_auto]"
        >
          <IconChip url={stat.iconUrl} championClass={championClass} className="size-7" />
          <div className="min-w-0">
            <div className="text-control text-fg truncate">{stat.label}</div>
            <div className="text-caption text-fg-muted tabular-nums">
              {stat.value.toLocaleString("en-US")}
            </div>
          </div>
          <div className="order-last col-span-3 sm:order-none sm:col-span-1">
            <SegmentBar fill={stat.fill} tone={stat.tone} label={stat.label} />
          </div>
          <span
            className="text-caption min-w-12 rounded-sm px-1.5 py-0.5 text-center font-bold text-black tabular-nums"
            style={{ background: toneColor[stat.tone] }}
          >
            {stat.badge ?? (stat.rank !== undefined ? `#${stat.rank}` : "-")}
          </span>
        </li>
      ))}
    </ul>
  );
}

interface FocusTint {
  from: string;
  to: string;
}

/** The colour of each stat focus tile, as mcoc.gg paints them (top, bottom of the gradient). */
const focusTints: Record<string, FocusTint> = {
  precision: { from: "#675818", to: "#d3b844" },
  cruelty: { from: "#675818", to: "#d3b844" },
  pierce: { from: "#511a61", to: "#ac46c9" },
  physicalresist: { from: "#16632b", to: "#1b953f" },
  special: { from: "#581649", to: "#992e7f" },
  armor: { from: "#07545d", to: "#1194a3" },
  protection: { from: "#0a441b", to: "#105e27" },
  glance: { from: "#582113", to: "#99452d" },
  energyresist: { from: "#442a50", to: "#84509c" },
  bulwark: { from: "#093817", to: "#15af44" },
  criticalpen: { from: "#133c4a", to: "#2c9ec4" },
  energypen: { from: "#582113", to: "#99452d" },
  physicalpen: { from: "#582113", to: "#99452d" },
  adrenaline: { from: "#0d5b42", to: "#47a98a" },
};

export interface DetailsFocusRow {
  /** "Attack" or "Defense". */
  label: string;
  /** What to focus on ("Critical Rating"). */
  value: string;
  iconUrl?: string | undefined;
  /** The source's icon name ("precision"): picks the tile colour. */
  icon?: string | undefined;
}

/** Stat focus: one row per side with the stat to build and its icon. */
export function DetailsFocus({
  rows,
  championClass,
}: {
  rows: readonly DetailsFocusRow[];
  championClass?: ChampionClass | undefined;
}) {
  if (rows.length === 0) return null;
  return (
    <ul className="border-line divide-line rounded-card divide-y overflow-hidden border">
      {rows.map((row) => (
        <li
          key={row.label}
          className="grid min-h-11 grid-cols-[5.5rem_minmax(0,1fr)_auto] items-center gap-3 px-3 py-2"
        >
          <span className="text-control text-fg-muted">{row.label}</span>
          <span className="text-control text-fg">{row.value}</span>
          <IconChip
            url={row.iconUrl}
            championClass={championClass}
            tint={row.icon ? focusTints[row.icon] : undefined}
            className="size-8"
          />
        </li>
      ))}
    </ul>
  );
}

export interface DetailsTileSource {
  title: string;
  lines: readonly string[];
}

export interface DetailsTileSpec {
  name: string;
  iconUrl?: string | undefined;
  /** The game's explanation of the effect (the glossary), in italics at the top of the tile. */
  description?: string | null | undefined;
  /** The parts of the champion's kit that explain this tile: a title and the lines that apply. */
  sources?: readonly DetailsTileSource[] | undefined;
  /** Small label next to the name ("Active", "Passive"). */
  badge?: string | undefined;
  /** Comes from a synergy: shown faded, with who it needs and what it does. */
  synergy?: { name: string; partners: readonly string[]; description: string } | null | undefined;
}

/**
 * Abilities, immunities and resistances as tiles with their icon, like mcoc.gg. A tile that has
 * an explanation (the glossary, the kit text it comes from, a synergy) opens to show it across
 * the row; a tile without one is plain.
 */
export function DetailsTiles({
  items,
  label,
  championClass,
}: {
  items: readonly DetailsTileSpec[];
  label?: string;
  championClass?: ChampionClass | undefined;
}) {
  if (items.length === 0) return null;
  return (
    <ul
      aria-label={label}
      className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2 sm:grid-cols-[repeat(auto-fill,minmax(150px,1fr))] md:grid-cols-[repeat(auto-fill,minmax(180px,1fr))]"
    >
      {items.map((item, index) => {
        const body = (
          <>
            <IconChip url={item.iconUrl} championClass={championClass} className="size-9" />
            <span className="min-w-0 flex-1">
              <span className="text-control text-fg block leading-5 break-words">{item.name}</span>
              {item.badge && (
                <span className="text-caption text-fg-muted block leading-4">{item.badge}</span>
              )}
            </span>
          </>
        );
        const opens =
          Boolean(item.description) || Boolean(item.sources?.length) || Boolean(item.synergy);
        return (
          <li key={`${item.name}-${index}`} className="contents">
            {opens ? (
              <details
                className={cn(
                  "rounded-card border-line bg-surface-2 border open:col-span-full",
                  item.synergy && "opacity-75 open:opacity-100",
                )}
              >
                <summary className="min-h-touch-target flex cursor-pointer list-none items-center gap-2.5 px-2.5 py-2">
                  {body}
                  <span aria-hidden className="text-fg-muted text-caption">
                    i
                  </span>
                </summary>
                <div className="border-line text-control flex flex-col gap-2 border-t px-3 py-2">
                  {item.synergy && (
                    <div className="flex flex-col gap-1">
                      <h5 className="text-fg font-semibold">
                        Synergy{item.synergy.partners.length > 0 ? " with " : ""}
                        {item.synergy.partners.join(", ")}
                      </h5>
                      <p className="text-fg-muted">{item.synergy.name}</p>
                      {item.synergy.description.split("\n").map((line) => (
                        <p key={line} className="text-fg">
                          {line}
                        </p>
                      ))}
                    </div>
                  )}
                  {item.description && <p className="text-fg-muted italic">{item.description}</p>}
                  {item.sources?.map((source) => (
                    <div key={source.title} className="flex flex-col gap-1">
                      <h5 className="text-fg font-semibold">{source.title}</h5>
                      {source.lines.map((line) => (
                        <p key={line} className="text-fg">
                          {line}
                        </p>
                      ))}
                    </div>
                  ))}
                </div>
              </details>
            ) : (
              <div className="rounded-card border-line bg-surface-2 min-h-touch-target flex items-center gap-2.5 border px-2.5 py-2">
                {body}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export interface DetailsKitBlockSpec {
  title: string;
  content: readonly string[];
}

/** The champion's whole kit text, a titled block per part (the "Detail" view of the abilities). */
export function DetailsKitBlocks({ blocks }: { blocks: readonly DetailsKitBlockSpec[] }) {
  if (blocks.length === 0) return null;
  return (
    <dl className="border-line divide-line rounded-card divide-y overflow-hidden border">
      {blocks.map((block, index) => (
        <div
          key={`${block.title}-${index}`}
          className="grid gap-1 px-3 py-2.5 sm:grid-cols-[minmax(0,11rem)_1fr] sm:gap-4"
        >
          <dt
            className={cn(
              "text-control font-semibold",
              /^signature ability/i.test(block.title) ? "text-accent" : "text-fg",
            )}
          >
            {block.title}
          </dt>
          <dd className="text-control text-fg flex flex-col gap-1.5">
            {block.content.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Two buttons that switch a section between its summary and its detail view. */
export function DetailsToggle({
  options,
  value,
  onChange,
}: {
  options: readonly { id: string; label: string }[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <div role="group" aria-label="View" className="flex gap-2">
      {options.map((option) => (
        <Chip
          key={option.id}
          aria-pressed={value === option.id}
          onClick={() => onChange(option.id)}
        >
          {option.label}
        </Chip>
      ))}
    </div>
  );
}

export interface DetailsRelicEffect {
  name: string;
  description: string;
  /** The effect's white icon. */
  iconUrl?: string | undefined;
  /** The source's icon name ("precision"): a Statcast tile takes the colour of that stat. */
  icon?: string | undefined;
}

export interface DetailsRelicSpec {
  name: string;
  /** "Statcast" or "Battlecast". */
  type: string;
  /** Kept with the relic but not shown: the tiles say what matters. */
  striker?: string | null | undefined;
  innate?: DetailsRelicEffect | null | undefined;
  abilities: readonly DetailsRelicEffect[];
  attributes: readonly DetailsRelicEffect[];
  /** For a Battlecast: the ability and attributes to pick, by name. */
  picks?: readonly string[] | undefined;
  /** The relic art, when the app has it. */
  imageUrl?: string | null | undefined;
}

/** The relic picture on a round, class-coloured backdrop; the art may stand out of the circle. */
function RelicArt({ url }: { url?: string | null | undefined }) {
  const [failed, setFailed] = useState(false);
  return (
    <span
      aria-hidden
      className="relative block size-20 shrink-0 rounded-full border-2 border-[var(--cls)]"
      style={{
        background:
          "radial-gradient(circle at 50% 40%, color-mix(in srgb, var(--cls) 38%, var(--surface)) 0%, var(--surface) 100%)",
      }}
    >
      {url && !failed && (
        <img
          src={url}
          alt=""
          loading="lazy"
          onError={() => setFailed(true)}
          className="absolute inset-0 size-full scale-[1.12] object-contain"
        />
      )}
    </span>
  );
}

/** Colour of a tile, as a CSS background and its border. */
interface RelicTint {
  background: string;
  border: string;
}

const classTint: RelicTint = {
  background: "linear-gradient(color-mix(in srgb, var(--cls) 55%, #000), var(--cls))",
  border: "var(--cls)",
};
const fallbackTint: RelicTint = { background: "#1fa9d6", border: "#1fa9d6" };

/**
 * The icons that say what a relic gives. Statcast: its two abilities, each in the colour of its
 * stat (as the stat focus). Battlecast: the picked ability and attributes, all in the class colour.
 */
function relicTiles(
  relic: DetailsRelicSpec,
): { name: string; iconUrl: string; tint: RelicTint; description: string; kind: string }[] {
  const statcast = relic.type.toLowerCase() === "statcast";
  const picks = new Set(relic.picks ?? []);
  const chosen = statcast
    ? relic.abilities.slice(0, 2)
    : [...relic.abilities, ...relic.attributes].filter((effect) => picks.has(effect.name));
  return chosen.flatMap((effect) => {
    if (!effect.iconUrl) return [];
    const stat = effect.icon ? focusTints[effect.icon] : undefined;
    const tint: RelicTint =
      statcast && stat
        ? { background: `linear-gradient(${stat.from}, ${stat.to})`, border: stat.to }
        : statcast
          ? fallbackTint
          : classTint;
    const kind = relic.attributes.includes(effect) ? "Attribute" : "Ability";
    return [
      { name: effect.name, iconUrl: effect.iconUrl, tint, description: effect.description, kind },
    ];
  });
}

/**
 * The recommended relics as a row, the best pick first: the relic art with the icons of what to
 * take (Statcast: its two abilities; Battlecast: the picked ability and attributes), like mcoc.gg.
 * The effect texts are kept with the data and shown as a tooltip only.
 */
export function DetailsRelics({ relics }: { relics: readonly DetailsRelicSpec[] }) {
  if (relics.length === 0) return null;
  return (
    <ul aria-label="Recommended relics" className="flex flex-wrap gap-x-2.5 gap-y-3">
      {relics.map((relic, index) => {
        const tiles = relicTiles(relic);
        return (
          <li key={relic.name} className="flex items-center gap-1.5">
            <span className="relative">
              <HintPopover
                label={`${relic.name}: show details`}
                content={
                  <div className="flex flex-col gap-1">
                    <p className="heading text-[15px] leading-5 font-bold">{relic.name}</p>
                    <p className="text-caption text-fg-muted">{relic.type}</p>
                    {relic.striker && <p className="text-small mt-1">{relic.striker}</p>}
                  </div>
                }
              >
                <RelicArt url={relic.imageUrl} />
              </HintPopover>
              {index === 0 && (
                <span className="bg-accent text-micro text-bg absolute top-0 left-0 rounded-sm px-1 font-bold">
                  Best
                </span>
              )}
            </span>
            <span className="flex flex-col justify-center gap-1">
              {tiles.map((tile) => (
                <HintPopover
                  key={tile.name}
                  label={`${tile.name}: show what it does`}
                  className="rounded-[6px]"
                  content={
                    <div className="flex flex-col gap-1">
                      <p className="heading text-[15px] leading-5 font-bold">{tile.name}</p>
                      <p className="text-caption text-fg-muted">{tile.kind}</p>
                      {tile.description && (
                        <p className="text-small mt-1 whitespace-pre-line">
                          {/* The source glues "Attacker: …Defender: …" together: one line each. */}
                          {tile.description.replace(/([.!%])(?=[A-Z][a-z]+: )/g, "$1\n")}
                        </p>
                      )}
                    </div>
                  }
                >
                  <span
                    className="flex size-6 items-center justify-center rounded-[6px] border"
                    style={{ background: tile.tint.background, borderColor: tile.tint.border }}
                  >
                    <img src={tile.iconUrl} alt="" className="size-[70%]" />
                  </span>
                </HintPopover>
              ))}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export interface DetailsSynergyPartner {
  name: string;
  /** Set when the champion is in the catalog: its portrait shows next to the name. */
  championClass?: ChampionClass | undefined;
  portraitUrl?: string | undefined;
  imageUrl?: string | null | undefined;
}

export interface DetailsSynergySpec {
  name: string;
  description: string;
  partners: readonly DetailsSynergyPartner[];
}

function PartnerAvatar({ partner }: { partner: DetailsSynergyPartner }) {
  if (!partner.championClass || !partner.portraitUrl) {
    // Without a portrait, phones still need a mark: the name is written from the tablet up only.
    return (
      <span
        role="img"
        aria-label={partner.name}
        className="border-line bg-surface-2 text-fg-muted flex size-6 items-center justify-center rounded-full border text-[11px] font-semibold md:hidden"
      >
        {partner.name.charAt(0)}
      </span>
    );
  }
  return (
    <ChampionAvatar
      name={partner.name}
      championClass={partner.championClass}
      portraitUrl={partner.portraitUrl}
      imageUrl={partner.imageUrl ?? null}
      className="size-6 border"
    />
  );
}

/**
 * Synergies as closed rows, like the relic alternatives: the name on the left, the partners on
 * the right (portraits only on phone, portrait and first name from the tablet up), and the effect
 * of each champion when opened.
 */
export function DetailsSynergies({ synergies }: { synergies: readonly DetailsSynergySpec[] }) {
  if (synergies.length === 0) return null;
  return (
    <div className="flex flex-col gap-1.5">
      {synergies.map((synergy, index) => {
        const [only, ...rest] = synergy.partners;
        return (
          <details
            key={`${synergy.name}-${index}`}
            className="rounded-card border-line group border"
          >
            <summary className="min-h-touch-target text-control text-fg flex cursor-pointer list-none items-center gap-2 px-3 py-2 md:flex-wrap">
              <span className="min-w-0 flex-1 md:max-w-full md:flex-none">{synergy.name}</span>
              {only && (
                <span className="flex shrink-0 items-center justify-end gap-1.5 md:min-w-0 md:flex-auto md:shrink">
                  <span className="flex shrink-0 -space-x-2">
                    {synergy.partners.slice(0, 3).map((partner) => (
                      <PartnerAvatar key={partner.name} partner={partner} />
                    ))}
                  </span>
                  <span className="text-caption text-fg-muted min-w-0 truncate max-md:hidden">
                    {only.name}
                  </span>
                  {/* Beside the name the others are counted; beside icons, those not drawn. */}
                  {rest.length > 0 && (
                    <span className="text-caption text-fg-muted shrink-0 max-md:hidden">
                      +{rest.length}
                    </span>
                  )}
                  {synergy.partners.length > 3 && (
                    <span className="text-caption text-fg-muted shrink-0 md:hidden">
                      +{synergy.partners.length - 3}
                    </span>
                  )}
                </span>
              )}
            </summary>
            <div className="border-line flex flex-col gap-1.5 border-t px-3 py-2">
              {synergy.description.split("\n").map((line) => (
                <p key={line} className="text-control text-fg-muted">
                  {line}
                </p>
              ))}
              {only && (
                <p className={cn("text-caption text-fg-muted", rest.length === 0 && "md:hidden")}>
                  With {synergy.partners.map((partner) => partner.name).join(", ")}
                </p>
              )}
            </div>
          </details>
        );
      })}
    </div>
  );
}

export interface DetailsRotationBlock {
  heading: string;
  steps: readonly { text: string; bullets: readonly string[] }[];
}

/** Text with moves written `{Special 2}`: each move becomes a small chip. */
function MovesText({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\{[^}]+\})/).map((part, index) =>
        part.startsWith("{") ? (
          <kbd
            key={index}
            className="bg-surface-2 border-line text-fg mx-0.5 rounded-md border px-1.5 py-0.5 align-baseline font-sans text-[12px] font-semibold"
          >
            {part.slice(1, -1)}
          </kbd>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}

/** Rotations: a heading and numbered steps, moves shown as chips, sub-points as bullets. */
export function DetailsRotation({ blocks }: { blocks: readonly DetailsRotationBlock[] }) {
  if (blocks.length === 0) return null;
  return (
    <div className="flex flex-col gap-4">
      {blocks.map((block) => (
        <div key={block.heading} className="flex flex-col gap-2">
          {block.heading && <DetailsSubheading>{block.heading}</DetailsSubheading>}
          <ol className="text-body text-fg marker:text-fg-muted flex list-decimal flex-col gap-2 pl-5">
            {block.steps.map((step, index) => (
              <li key={index} className="leading-7">
                <MovesText text={step.text} />
                {step.bullets.length > 0 && (
                  <ul className="mt-1 flex list-disc flex-col gap-1 pl-5">
                    {step.bullets.map((bullet) => (
                      <li key={bullet}>
                        <MovesText text={bullet} />
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}

/** A hit code: first letter C (contact) or P (projectile), second P (physical) or E (energy). */
function hitMeta(code: string): { projectile: boolean; energy: boolean; title: string } {
  const projectile = code.startsWith("P");
  const energy = code.endsWith("E");
  return {
    projectile,
    energy,
    title: `${projectile ? "Projectile" : "Contact"} ${energy ? "energy" : "physical"}`,
  };
}

/**
 * The hits of the basic attacks, one column per attack: a square for a contact hit, a circle for a
 * projectile, orange for physical damage and blue for energy.
 */
export function DetailsHits({
  attacks,
}: {
  attacks: readonly { label: string; hits: readonly string[] }[];
}) {
  if (attacks.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      <ul className="border-line rounded-card grid grid-cols-7 overflow-hidden border">
        {attacks.map((attack) => (
          <li
            key={attack.label}
            className="border-line flex flex-col items-center gap-1.5 border-r py-2 last:border-r-0"
          >
            <span className="text-caption text-fg-muted font-semibold">{attack.label}</span>
            <span className="flex min-h-5 flex-col items-center gap-1">
              {attack.hits.length === 0 ? (
                <span className="text-fg-muted">-</span>
              ) : (
                attack.hits.map((code, index) => {
                  const meta = hitMeta(code);
                  return (
                    <span
                      key={index}
                      title={meta.title}
                      role="img"
                      aria-label={meta.title}
                      className={cn(
                        "size-3.5",
                        meta.projectile ? "rounded-full" : "rounded-[3px]",
                        meta.energy ? "bg-[#4aa8ff]" : "bg-[#ff8d07]",
                      )}
                    />
                  );
                })
              )}
            </span>
          </li>
        ))}
      </ul>
      <p className="text-caption text-fg-muted">
        Square: contact, circle: projectile. Orange: physical damage, blue: energy damage.
      </p>
    </div>
  );
}

export interface DetailsPrestigeEntry {
  stars: number;
  rank: number;
  ascension: number;
  /** Prestige at each signature level: the index is the level, so `values[200]` is signature 200. */
  values: readonly number[];
}

const prestigeSteps = [0, 100, 200];

/**
 * Prestige of a champion for the rarity, rank, ascension and signature the player picks. The
 * numbers come ready from the server, one list per combination, so nothing is calculated here.
 * Starts on the highest rarity, rank and ascension, at the highest signature.
 */
export function DetailsPrestige({ entries }: { entries: readonly DetailsPrestigeEntry[] }) {
  const stars = [...new Set(entries.map((entry) => entry.stars))].sort((a, b) => b - a);
  const best = entries.reduce<DetailsPrestigeEntry | undefined>(
    (top, entry) =>
      !top ||
      entry.stars > top.stars ||
      (entry.stars === top.stars &&
        (entry.rank > top.rank || (entry.rank === top.rank && entry.ascension > top.ascension)))
        ? entry
        : top,
    undefined,
  );
  const [pickedStars, setStars] = useState(best?.stars);
  const [pickedRank, setRank] = useState(best?.rank);
  const [pickedAscension, setAscension] = useState(best?.ascension);
  const [signature, setSignature] = useState<number | null>(null);
  if (!best || pickedStars === undefined) return null;

  const ofStars = entries.filter((entry) => entry.stars === pickedStars);
  const ranks = [...new Set(ofStars.map((entry) => entry.rank))].sort((a, b) => a - b);
  const rank = ranks.includes(pickedRank ?? -1) ? pickedRank! : ranks[ranks.length - 1]!;
  const ofRank = ofStars.filter((entry) => entry.rank === rank);
  const ascensions = [...new Set(ofRank.map((entry) => entry.ascension))].sort((a, b) => a - b);
  const ascension = ascensions.includes(pickedAscension ?? -1)
    ? pickedAscension!
    : ascensions[ascensions.length - 1]!;
  const entry = ofRank.find((candidate) => candidate.ascension === ascension)!;
  const maxSignature = entry.values.length - 1;
  const level = Math.min(signature ?? maxSignature, maxSignature);
  const steps = [
    ...new Set([...prestigeSteps.filter((step) => step <= maxSignature), maxSignature]),
  ];

  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label="Rarity" className="flex flex-wrap gap-2">
        {stars.map((value) => (
          <Chip key={value} selected={value === pickedStars} onClick={() => setStars(value)}>
            {value}★
          </Chip>
        ))}
      </div>
      <div role="group" aria-label="Rank" className="flex flex-wrap gap-2">
        {ranks.map((value) => (
          <Chip key={value} selected={value === rank} onClick={() => setRank(value)}>
            R{value}
          </Chip>
        ))}
      </div>
      {ascensions.length > 1 && (
        <div role="group" aria-label="Ascension" className="flex flex-wrap gap-2">
          {ascensions.map((value) => (
            <Chip key={value} selected={value === ascension} onClick={() => setAscension(value)}>
              {value === 0 ? "None" : `A${value}`}
            </Chip>
          ))}
        </div>
      )}
      <div className="border-line bg-surface-2 rounded-card flex flex-col gap-2 border p-3">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-caption text-fg-muted">Signature {level}</span>
          <span
            aria-live="polite"
            className="text-accent-ink text-2xl font-bold tabular-nums"
            data-testid="prestige-value"
          >
            {entry.values[level]!.toLocaleString("en-US")}
          </span>
        </div>
        <input
          type="range"
          aria-label="Signature level"
          min={0}
          max={maxSignature}
          step={1}
          value={level}
          onChange={(event) => setSignature(Number(event.target.value))}
          className="accent-accent h-8 w-full cursor-pointer"
        />
      </div>
      <ul className="border-line divide-line rounded-card divide-y overflow-hidden border">
        {steps.map((step) => (
          <li key={step} className="flex min-h-11 items-center justify-between gap-3 px-3 py-2">
            <span className="text-control text-fg">Signature {step}</span>
            <span className="text-control text-fg tabular-nums">
              {entry.values[step]!.toLocaleString("en-US")}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
