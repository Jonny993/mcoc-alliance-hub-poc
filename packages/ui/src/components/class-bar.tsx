import { cn } from "../lib/cn";
import { championClassLabels, type ChampionClass } from "./champion-card";
import { ClassIcon } from "./class-icon";
import { ProgressBar } from "./progress-bar";

export const championClassOrder: ChampionClass[] = [
  "cosmic",
  "tech",
  "mutant",
  "skill",
  "science",
  "mystic",
];

/**
 * One row of the class distribution: class name, bar in the class colour, count.
 * Show all six classes in `championClassOrder`, on a shared `max`.
 */
export function ClassBar({
  championClass,
  value,
  max,
  className,
}: {
  championClass: ChampionClass;
  value: number;
  max: number;
  className?: string;
}) {
  const label = championClassLabels[championClass];
  return (
    <div
      data-slot="class-bar"
      className={cn(
        "text-fg-muted grid grid-cols-[64px_auto_1fr_40px] items-center gap-3 text-sm leading-5",
        className,
      )}
    >
      <span>{label}</span>
      <ClassIcon championClass={championClass} size={12} />
      <ProgressBar label={label} value={value} max={max} championClass={championClass} thick />
      <b className="text-fg text-right font-bold">{value}</b>
    </div>
  );
}
