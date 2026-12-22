import type * as React from "react";
export type ChampionClass = "Cosmic" | "Tech" | "Mutant" | "Skill" | "Science" | "Mystic";
export type IconName =
  | "map"
  | "shield"
  | "target"
  | "video"
  | "roster"
  | "users"
  | "chart"
  | "star"
  | "gem"
  | "more"
  | "search"
  | "filter"
  | "chevron"
  | "down"
  | "back"
  | "plus"
  | "ban";
export type Section =
  | "war"
  | "defense"
  | "counters"
  | "videos"
  | "roster"
  | "members"
  | "stats"
  | "champions"
  | "relics";

export interface IconProps {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  /** Accessible name; omit when a text label is next to it. */ label?: string;
  className?: string;
}
export declare function Icon(props: IconProps): React.ReactElement;
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  icon?: IconName;
}
export declare function Button(props: ButtonProps): React.ReactElement;
export interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  count?: number;
  classColor?: ChampionClass;
}
export declare function Chip(props: ChipProps): React.ReactElement;
export interface BanChipProps {
  classColor: ChampionClass;
  children: React.ReactNode;
}
export declare function BanChip(props: BanChipProps): React.ReactElement;
export interface BadgeProps {
  tone?: "neutral" | "outline" | "accent";
  className?: string;
  children: React.ReactNode;
}
export declare function Badge(props: BadgeProps): React.ReactElement;
export interface SeasonBadgeProps {
  inSeason?: boolean;
}
export declare function SeasonBadge(props: SeasonBadgeProps): React.ReactElement;
export interface SegmentedItem {
  value: string;
  label: React.ReactNode;
  hint?: React.ReactNode;
}
export interface SegmentedControlProps {
  items: SegmentedItem[];
  value: string;
  onChange?: (value: string) => void;
  label: string;
  fit?: boolean;
  className?: string;
}
export declare function SegmentedControl(props: SegmentedControlProps): React.ReactElement;
export interface SearchFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  placeholder: string;
}
export declare function SearchField(props: SearchFieldProps): React.ReactElement;
export interface SelectProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {}
export declare function Select(props: SelectProps): React.ReactElement;
export interface AvatarProps {
  name?: string;
  initials?: string;
  round?: boolean;
  className?: string;
}
export declare function Avatar(props: AvatarProps): React.ReactElement;
export interface ChampionCardProps {
  name: string;
  championClass: ChampionClass;
  rarity?: string;
  rank?: string;
  ascension?: "A1" | "A2" | "A3" | "A4";
  sig?: number;
  subtitle?: string;
  initials?: string;
  onClick?: () => void;
  className?: string;
}
export declare function ChampionCard(props: ChampionCardProps): React.ReactElement;
export interface NodeProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  number: number;
  variant?: "default" | "mine" | "boss" | "fight";
  defender?: string;
}
export declare function Node(props: NodeProps): React.ReactElement;
export interface StatTileProps {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  className?: string;
}
export declare function StatTile(props: StatTileProps): React.ReactElement;
export interface ProgressBarProps {
  value: number;
  max?: number;
  classColor?: ChampionClass;
  label: string;
  className?: string;
}
export declare function ProgressBar(props: ProgressBarProps): React.ReactElement;
export interface ClassBarProps {
  championClass: ChampionClass;
  value: number;
  max: number;
}
export declare function ClassBar(props: ClassBarProps): React.ReactElement;
export interface CardProps {
  title?: string;
  className?: string;
  children?: React.ReactNode;
}
export declare function Card(props: CardProps): React.ReactElement;
export interface ListRowProps {
  title: React.ReactNode;
  meta?: React.ReactNode;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  href?: string;
  className?: string;
}
export declare function ListRow(props: ListRowProps): React.ReactElement;
export interface PageTitleProps {
  actions?: React.ReactNode;
  children: React.ReactNode;
}
export declare function PageTitle(props: PageTitleProps): React.ReactElement;
export interface AppNavProps {
  variant?: "bottom" | "rail" | "sidebar";
  current?: Section;
  hrefFor?: (section: Section) => string;
}
export declare function AppNav(props: AppNavProps): React.ReactElement;
declare global {
  interface Window {
    MCOC: {
      Icon: typeof Icon;
      Button: typeof Button;
      Chip: typeof Chip;
      BanChip: typeof BanChip;
      Badge: typeof Badge;
      SeasonBadge: typeof SeasonBadge;
      SegmentedControl: typeof SegmentedControl;
      SearchField: typeof SearchField;
      Select: typeof Select;
      Avatar: typeof Avatar;
      ChampionCard: typeof ChampionCard;
      Node: typeof Node;
      StatTile: typeof StatTile;
      ProgressBar: typeof ProgressBar;
      ClassBar: typeof ClassBar;
      Card: typeof Card;
      ListRow: typeof ListRow;
      PageTitle: typeof PageTitle;
      AppNav: typeof AppNav;
      CLASSES: ChampionClass[];
    };
  }
}
