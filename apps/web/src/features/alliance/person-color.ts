const COLORS = [
  "var(--class-cosmic)",
  "var(--class-mutant)",
  "var(--class-science)",
  "var(--class-mystic)",
  "var(--class-tech)",
  "var(--class-skill)",
] as const;

/** A color for one account, the same everywhere, to show which players belong to one person. */
export function personColor(userId: string): string {
  let hash = 0;
  for (const char of userId) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return COLORS[hash % COLORS.length]!;
}
