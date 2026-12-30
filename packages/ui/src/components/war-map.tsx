import type { ReactNode } from "react";

import { cn } from "../lib/cn";

export type WarMapSection = "boss" | "diamonds" | "islands" | "step2" | "step1";

export const warMapSectionLabels: Record<WarMapSection, string> = {
  boss: "Boss",
  diamonds: "Diamonds",
  islands: "Islands",
  step2: "Step 2",
  step1: "Step 1",
};

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

/**
 * The classic Alliance War map: boss on top, then diamonds, islands, step 2 and step 1.
 * Step rows have nine columns, one per path, grouped by three.
 */
export const classicWarMap = {
  boss: [50],
  /** Two rows of two. */
  diamonds: [
    [48, 49],
    [46, 47],
  ],
  /** Centre group above, left and right groups below. */
  islands: { centre: [43, 44, 45], left: [40, 41, 42], right: [37, 38, 39] },
  /** Nine paths: top row and bottom row. */
  step2: { top: range(28, 36), bottom: range(19, 27) },
  step1: { top: range(10, 18), bottom: range(1, 9) },
} as const;

function Section({
  section,
  children,
  className,
}: {
  section: WarMapSection;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      aria-label={warMapSectionLabels[section]}
      className={cn("rounded-card border-line bg-surface/60 border p-3 md:p-4", className)}
    >
      <h3 className="heading text-fg-muted mb-2 text-[11px] font-bold tracking-[0.12em] uppercase">
        {warMapSectionLabels[section]}
      </h3>
      {children}
    </section>
  );
}

export interface WarMapProps {
  /** Content of one node (for example a {@link WarMapSlot}); the map only lays them out. */
  renderNode: (node: number) => ReactNode;
  className?: string;
}

/**
 * The 50-node war map laid out like the reference app. It holds no data: defense and attack
 * both pass what each node shows through `renderNode`.
 */
export function WarMap({ renderNode, className }: WarMapProps) {
  const cell = (node: number) => <span key={node}>{renderNode(node)}</span>;
  const stepRows = (top: readonly number[], bottom: readonly number[]) => (
    <div className="grid grid-cols-9">
      {top.map((topNode, index) => (
        <div
          key={topNode}
          className={cn(
            "flex flex-col items-center gap-1",
            index % 3 === 0 && index > 0 && "border-line/70 border-l",
          )}
        >
          {cell(topNode)}
          {cell(bottom[index]!)}
        </div>
      ))}
    </div>
  );
  const { boss, diamonds, islands, step2, step1 } = classicWarMap;

  return (
    <div data-slot="war-map" className={cn("flex flex-col gap-3", className)}>
      <Section section="boss" className="border-danger/40">
        <div className="flex justify-center">{boss.map(cell)}</div>
      </Section>
      <Section section="diamonds">
        <div className="flex flex-col items-center gap-1">
          {diamonds.map((row) => (
            <div key={row.join("-")} className="flex gap-[clamp(24px,8vw,72px)]">
              {row.map(cell)}
            </div>
          ))}
        </div>
      </Section>
      <Section section="islands">
        <div className="flex flex-col gap-2">
          <div className="flex justify-center">
            <div className="flex gap-1">{islands.centre.map(cell)}</div>
          </div>
          <div className="flex justify-between">
            <div className="flex gap-1">{islands.left.map(cell)}</div>
            <div className="flex gap-1">{islands.right.map(cell)}</div>
          </div>
        </div>
      </Section>
      <Section section="step2">{stepRows(step2.top, step2.bottom)}</Section>
      <Section section="step1">{stepRows(step1.top, step1.bottom)}</Section>
    </div>
  );
}

/** A line break may follow "_" and "-": "Zeta_Alpha" wraps after the underscore. */
export function breakable(text: string): string {
  return text.replace(/([_-])/g, "$1\u200b");
}

export interface WarMapSlotProps {
  number: number;
  /** Accessible description of what the node holds, appended to "Node N". */
  description?: string | undefined;
  /** Red number: something needs fixing (for example a duplicate defender). */
  danger?: boolean;
  /** The node is highlighted (for example the node open in a side panel). */
  selected?: boolean;
  onClick?: () => void;
  /**
   * A line of text under the number (for example the player). Pass `""` on nodes without one when
   * the others have it: the space stays, so the nodes line up. Leave it out on maps without names.
   */
  caption?: string | undefined;
  /** What sits in the circle (a portrait, a mark). Empty nodes show a dashed circle. */
  children?: ReactNode;
}

/** One tappable node of the war map: a circle with its number underneath. */
export function WarMapSlot({
  number,
  description,
  danger = false,
  selected = false,
  onClick,
  caption,
  children,
}: WarMapSlotProps) {
  return (
    <button
      type="button"
      data-node={number}
      aria-pressed={selected || undefined}
      onClick={onClick}
      aria-label={`Node ${number}, ${description ?? "empty"}`}
      className={cn(
        "hover:bg-surface-2/70 focus-visible:outline-accent-ink flex w-[clamp(34px,9vw,60px)] cursor-pointer flex-col items-center gap-1 rounded-md py-1 focus-visible:outline-2",
        selected && "bg-surface-2",
      )}
    >
      {children || (
        <span
          aria-hidden
          className="border-fg-muted/60 bg-surface-2/40 size-[clamp(30px,8vw,52px)] rounded-full border-2 border-dashed"
        />
      )}
      <span
        className={cn(
          "text-[11px] leading-none font-semibold tabular-nums",
          danger ? "text-danger" : "text-fg-muted",
        )}
      >
        {number}
      </span>
      {caption !== undefined && (
        <span
          aria-hidden
          // Two lines always, even when empty, so a node without a name does not shift the rest.
          className="text-fg-muted -mt-0.5 line-clamp-2 h-[2.1em] w-full overflow-hidden text-center text-[9px] leading-[1.05] [overflow-wrap:anywhere] md:text-[11px]"
        >
          {breakable(caption)}
        </span>
      )}
    </button>
  );
}
