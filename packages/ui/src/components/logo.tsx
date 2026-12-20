import { useId, type ComponentProps } from "react";

import { cn } from "../lib/cn";

/**
 * The three logo proposals for MCOC Alliance HUB, all original and drawn only with theme
 * tokens (`--accent`, `--accent-ink`, `--accent-soft`, `--line`, `--surface`), so they follow
 * the active theme. All three are kept in the library on purpose: the app picks one in
 * `apps/web/src/lib/brand.ts`.
 *
 * - `hub`: a hexagon (the hub) linked to three nodes, one per battlegroup. Animation: the nodes pulse in turn.
 * - `shield`: an angular shield with an "A" and a cosmic spark. Animation: a light scans across.
 * - `node`: a war-map node ring with the alliance dot inside. Animation: the ring draws itself.
 * - `energy`: segmented rings and an octagonal core with a colour-split glitch (proposed by the maintainer). Animation: the colour layers jitter.
 * - `mah`: the M-A-H monogram inside three counter-rotating shield rings with an irregular colour glitch (proposed by the maintainer). Animation: rings turn, glitch bursts.
 */
export const logoVariants = ["hub", "shield", "node", "energy", "mah"] as const;
export type LogoVariant = (typeof logoVariants)[number];

export const logoVariantLabels: Record<LogoVariant, string> = {
  hub: "Hub and nodes",
  shield: "Shield",
  node: "War node",
  energy: "Energy core",
  mah: "MAH glitch monogram",
};

export interface LogoProps extends Omit<ComponentProps<"svg">, "children"> {
  variant?: LogoVariant;
  /** Pixel size of the square mark. */
  size?: number;
  /** Play the loader animation of this variant (respects reduced motion). */
  animated?: boolean;
  /** Accessible name. Without it the mark is decorative. */
  label?: string | undefined;
}

/** Corners of a pointy-top hexagon of radius `r` around (32, 32). */
function hexagonPoints(r: number): string {
  return Array.from({ length: 6 }, (_, k) => {
    const angle = ((-90 + 60 * k) * Math.PI) / 180;
    return `${(32 + r * Math.cos(angle)).toFixed(2)},${(32 + r * Math.sin(angle)).toFixed(2)}`;
  }).join(" ");
}

const energyOuter =
  "M 444.26 267.0 A 195 195 0 0 1 399.38 375.34 M 375.34 399.38 A 195 195 0 0 1 267.0 444.26 M 233.0 444.26 A 195 195 0 0 1 124.66 399.38 M 100.62 375.34 A 195 195 0 0 1 55.74 267.0 M 55.74 233.0 A 195 195 0 0 1 100.62 124.66 M 124.66 100.62 A 195 195 0 0 1 233.0 55.74 M 267.0 55.74 A 195 195 0 0 1 375.34 100.62 M 399.38 124.66 A 195 195 0 0 1 444.26 233.0";
const energyMiddle =
  "M 401.17 265.89 A 152 152 0 0 1 396.11 291.9 L 347.01 290.18 L 382.94 323.69 A 152 152 0 0 1 368.13 345.66 M 345.66 368.13 A 152 152 0 0 1 323.69 382.94 L 290.18 347.01 L 291.9 396.11 A 152 152 0 0 1 265.89 401.17 M 234.11 401.17 A 152 152 0 0 1 208.1 396.11 L 209.82 347.01 L 176.31 382.94 A 152 152 0 0 1 154.34 368.13 M 131.87 345.66 A 152 152 0 0 1 117.06 323.69 L 152.99 290.18 L 103.89 291.9 A 152 152 0 0 1 98.83 265.89 M 98.83 234.11 A 152 152 0 0 1 103.89 208.1 L 152.99 209.82 L 117.06 176.31 A 152 152 0 0 1 131.87 154.34 M 154.34 131.87 A 152 152 0 0 1 176.31 117.06 L 209.82 152.99 L 208.1 103.89 A 152 152 0 0 1 234.11 98.83 M 265.89 98.83 A 152 152 0 0 1 291.9 103.89 L 290.18 152.99 L 323.69 117.06 A 152 152 0 0 1 345.66 131.87 M 368.13 154.34 A 152 152 0 0 1 382.94 176.31 L 347.01 209.82 L 396.11 208.1 A 152 152 0 0 1 401.17 234.11";
const energyCore =
  "M 317.63 257.11 L 310.16 265.0 L 303.14 281.93 L 302.85 292.79 L 292.79 302.85 L 281.93 303.14 L 265.0 310.16 L 257.11 317.63 L 242.89 317.63 L 235.0 310.16 L 218.07 303.14 L 207.21 302.85 L 197.15 292.79 L 196.86 281.93 L 189.84 265.0 L 182.37 257.11 L 182.37 242.89 L 189.84 235.0 L 196.86 218.07 L 197.15 207.21 L 207.21 197.15 L 218.07 196.86 L 235.0 189.84 L 242.89 182.37 L 257.11 182.37 L 265.0 189.84 L 281.93 196.86 L 292.79 197.15 L 302.85 207.21 L 303.14 218.07 L 310.16 235.0 L 317.63 242.89 Z";

const mahOuter =
  "M 272 58 L 325 76 L 342 66 A 195 195 0 0 1 434 158 L 424 175 L 442 228 M 442 272 L 424 325 L 434 342 A 195 195 0 0 1 342 434 L 325 424 L 272 442 M 228 442 L 175 424 L 158 434 A 195 195 0 0 1 66 342 L 76 325 L 58 272 M 58 228 L 76 175 L 66 158 A 195 195 0 0 1 158 66 L 175 76 L 228 58";
const mahMiddle =
  "M 268 104 A 148 148 0 0 1 396 232 M 396 268 A 148 148 0 0 1 268 396 M 232 396 A 148 148 0 0 1 104 268 M 104 232 A 148 148 0 0 1 232 104";
const mahInner =
  "M 275 135 A 118 118 0 0 1 365 275 M 340 335 A 118 118 0 0 1 160 335 M 135 275 A 118 118 0 0 1 225 135";

const hubNodes = [
  { x: 32, y: 7 },
  { x: 53.65, y: 44.5 },
  { x: 10.35, y: 44.5 },
] as const;

export function Logo({
  variant = "hub",
  size = 48,
  animated = false,
  label,
  className,
  ...props
}: LogoProps) {
  const clipId = useId();
  const coreId = useId();
  const mahId = useId();
  const a11y = label ? { role: "img", "aria-label": label } : { "aria-hidden": true };
  return (
    <svg
      data-slot="logo"
      data-variant={variant}
      data-animated={animated ? "true" : undefined}
      viewBox={variant === "energy" || variant === "mah" ? "0 0 500 500" : "0 0 64 64"}
      width={size}
      height={size}
      fill="none"
      className={cn("shrink-0", className)}
      {...a11y}
      {...props}
    >
      {variant === "hub" && (
        <g strokeLinecap="round" strokeLinejoin="round">
          {hubNodes.map((n, i) => (
            <line
              key={`l${i}`}
              x1={32}
              y1={32}
              x2={n.x}
              y2={n.y}
              stroke="var(--line)"
              strokeWidth={2}
            />
          ))}
          <polygon
            points={hexagonPoints(15)}
            fill="var(--surface)"
            stroke="var(--accent)"
            strokeWidth={3}
          />
          <circle cx={32} cy={32} r={5} fill="var(--accent)" />
          {hubNodes.map((n, i) => (
            <circle
              key={`n${i}`}
              data-part="node"
              cx={n.x}
              cy={n.y}
              r={5}
              fill="var(--accent-soft)"
              stroke="var(--accent-ink)"
              strokeWidth={2.5}
              style={{ animationDelay: `${i * 0.3}s` }}
            />
          ))}
        </g>
      )}

      {variant === "shield" && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <clipPath id={clipId}>
            <path d="M32 3 L57 12 V34 L32 61 L7 34 V12 Z" />
          </clipPath>
          <path
            d="M32 3 L57 12 V34 L32 61 L7 34 V12 Z"
            fill="var(--accent-soft)"
            stroke="var(--accent)"
            strokeWidth={3}
          />
          <path
            d="M19 46 L32 17 L45 46 M25.5 38 H38.5"
            stroke="var(--accent-ink)"
            strokeWidth={4}
          />
          <path
            data-part="spark"
            d="M32 26 L33.6 29.4 L37 31 L33.6 32.6 L32 36 L30.4 32.6 L27 31 L30.4 29.4 Z"
            fill="var(--accent)"
          />
          <g clipPath={`url(#${clipId})`}>
            <g data-part="scan">
              <rect
                x={-24}
                y={0}
                width={14}
                height={64}
                fill="var(--accent-ink)"
                opacity={0.5}
                transform="skewX(-18)"
              />
            </g>
          </g>
        </g>
      )}

      {variant === "node" && (
        <g strokeLinecap="round">
          <circle cx={32} cy={32} r={26} stroke="var(--line)" strokeWidth={4} />
          <circle
            data-part="ring"
            cx={32}
            cy={32}
            r={26}
            pathLength={100}
            stroke="var(--accent)"
            strokeWidth={4}
            strokeDasharray="100 100"
            transform="rotate(-90 32 32)"
          />
          <circle cx={32} cy={32} r={16} fill="var(--accent-soft)" />
          <circle data-part="core" cx={32} cy={32} r={6} fill="var(--accent)" />
          {[0, 1, 2].map((i) => {
            const angle = ((-90 + i * 120) * Math.PI) / 180;
            return (
              <circle
                key={i}
                cx={32 + 11 * Math.cos(angle)}
                cy={32 + 11 * Math.sin(angle)}
                r={2.2}
                fill="var(--accent-ink)"
              />
            );
          })}
        </g>
      )}

      {variant === "energy" && (
        <>
          <defs>
            <g id={coreId} fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path strokeWidth={11} d={energyOuter} />
              <path strokeWidth={10} d={energyMiddle} />
              <path strokeWidth={10} d={energyCore} />
            </g>
            <clipPath id={`${clipId}-slice`}>
              <rect x={0} y={168} width={500} height={14} />
              <rect x={0} y={318} width={500} height={12} />
            </clipPath>
          </defs>
          <use
            data-part="glitch-a"
            href={`#${coreId}`}
            stroke="var(--accent)"
            transform="translate(-5, -2)"
            opacity={0.9}
          />
          <use
            data-part="glitch-b"
            href={`#${coreId}`}
            stroke="var(--danger)"
            transform="translate(5, 2)"
            opacity={0.9}
          />
          <use href={`#${coreId}`} stroke="var(--text)" />
          <g clipPath={`url(#${clipId}-slice)`} transform="translate(10, 0)">
            <g data-part="glitch-slice">
              <use href={`#${coreId}`} stroke="var(--accent)" transform="translate(-4, 0)" />
              <use href={`#${coreId}`} stroke="var(--text)" />
            </g>
          </g>
        </>
      )}

      {variant === "mah" && (
        <>
          <defs>
            <g id={mahId} fill="none" strokeLinecap="round" strokeLinejoin="round">
              <g data-part="ring-outer">
                <path strokeWidth={9} d={mahOuter} />
              </g>
              <g data-part="ring-middle">
                <path strokeWidth={8} d={mahMiddle} />
              </g>
              <g data-part="ring-inner">
                <path strokeWidth={7} d={mahInner} />
              </g>
              <path strokeWidth={9} d="M 192 315 L 192 175 L 250 225 L 308 175 L 308 315" />
              <path strokeWidth={8} d="M 218 315 L 250 238 L 282 315 M 228 290 L 272 290" />
              <path
                strokeWidth={8}
                d="M 168 205 L 168 315 M 168 258 L 250 298 L 332 258 M 332 205 L 332 315"
              />
            </g>
            <clipPath id={`${mahId}-slice`}>
              <rect x={0} y={155} width={500} height={14} />
              <rect x={0} y={250} width={500} height={12} />
              <rect x={0} y={340} width={500} height={16} />
            </clipPath>
          </defs>
          <use
            data-part="mah-a"
            href={`#${mahId}`}
            stroke="var(--accent)"
            transform="translate(-3, -1)"
            opacity={0.85}
          />
          <use
            data-part="mah-b"
            href={`#${mahId}`}
            stroke="var(--danger)"
            transform="translate(3, 1)"
            opacity={0.85}
          />
          <use data-part="mah-main" href={`#${mahId}`} stroke="var(--text)" />
          <g clipPath={`url(#${mahId}-slice)`} data-part="mah-slice" opacity={0}>
            <use href={`#${mahId}`} stroke="var(--accent)" transform="translate(-5, 0)" />
            <use href={`#${mahId}`} stroke="var(--text)" />
          </g>
        </>
      )}
    </svg>
  );
}
