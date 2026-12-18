import {
  Ban,
  ChartColumn,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Ellipsis,
  Funnel,
  Gem,
  LayoutGrid,
  Map,
  Plus,
  Search,
  Shield,
  Star,
  Target,
  Users,
  Video,
  type LucideIcon,
} from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "../lib/cn";

/** The design system icon names, mapped to lucide-react glyphs. Each section has its own icon. */
export const icons = {
  map: Map,
  shield: Shield,
  target: Target,
  video: Video,
  roster: LayoutGrid,
  users: Users,
  chart: ChartColumn,
  star: Star,
  gem: Gem,
  more: Ellipsis,
  search: Search,
  filter: Funnel,
  chevron: ChevronRight,
  down: ChevronDown,
  back: ChevronLeft,
  plus: Plus,
  ban: Ban,
} as const satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof icons;
export const iconNames = Object.keys(icons) as IconName[];

export interface IconProps extends Omit<ComponentProps<"svg">, "ref"> {
  name: IconName;
  size?: number;
  /** Accessible name. Only for an icon that stands alone; next to a text label leave it out. */
  label?: string | undefined;
}

/** Stroke icon on a 24px grid, 1.8 stroke, in the current text colour. */
export function Icon({ name, size = 22, label, className, ...props }: IconProps) {
  const Glyph = icons[name];
  return (
    <Glyph
      data-slot="icon"
      data-icon={name}
      size={size}
      strokeWidth={1.8}
      className={cn("shrink-0", className)}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      {...props}
    />
  );
}
