import { useId, type ComponentProps } from "react";

import { cn } from "../lib/cn";

/**
 * The three logo proposals for MCOC Alliance Hub, all original and drawn only with theme
 * tokens (`--accent`, `--accent-ink`, `--accent-soft`, `--line`, `--surface`), so they follow
 * the active theme. All three are kept in the library on purpose: the app picks one in
 * `apps/web/src/lib/brand.ts`.
 *
 * - `hub`: a hexagon (the hub) linked to three nodes, one per battlegroup. Animation: the nodes pulse in turn.
 * - `shield`: an angular shield with an "A" and a cosmic spark. Animation: a light scans across.
 * - `node`: a war-map node ring with the alliance dot inside. Animation: the ring draws itself.
 */
export const logoVariants = ["hub", "shield", "node"] as const;
export type LogoVariant = (typeof logoVariants)[number];

export const logoVariantLabels: Record<LogoVariant, string> = {
  hub: "Hub and nodes",
  shield: "Shield",
  node: "War node",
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
  const a11y = label ? { role: "img", "aria-label": label } : { "aria-hidden": true };
  return (
    <svg
      data-slot="logo"
      data-variant={variant}
      data-animated={animated ? "true" : undefined}
      viewBox="0 0 64 64"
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
    </svg>
  );
}
