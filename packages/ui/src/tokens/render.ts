/**
 * Renders `tokens.json` (the design system's source of truth) to CSS.
 * The output is committed as `src/styles/tokens.css`; `pnpm tokens` regenerates it
 * and a unit test fails when the two drift apart.
 */

export interface ColorToken {
  name: string;
  value: string | Record<string, string>;
  usage?: string;
}
export interface PlainToken {
  name: string;
  value: string;
  usage?: string;
}
export interface TypeStyle {
  name: string;
  fontSize: string;
  lineHeight?: string;
  fontWeight?: number;
  letterSpacing?: string;
}
export interface Tokens {
  name: string;
  color: { themes: { id: string; name: string }[]; tokens: ColorToken[] };
  type: {
    families: Record<string, string>;
    groups: { name: string; family: string; styles: TypeStyle[] }[];
  };
  spacing: { tokens: PlainToken[] };
  radius: { tokens: PlainToken[] };
  size: { tokens: PlainToken[] };
}

/** Self-hosted variable fonts (Fontsource) register their family as "<Name> Variable". */
const VARIABLE_FONTS = ["Inter Tight", "Inter", "Oxanium", "Space Grotesk"];

export function withVariableFaces(stack: string): string {
  return stack
    .split(",")
    .map((part) => part.trim())
    .flatMap((part) => {
      const name = part.replace(/^"|"$/g, "");
      return VARIABLE_FONTS.includes(name) ? [`"${name} Variable"`, part] : [part];
    })
    .join(", ");
}

function colorValue(token: ColorToken, themeId: string, firstTheme: string): string {
  if (typeof token.value === "string") return token.value;
  return token.value[themeId] ?? token.value[firstTheme] ?? "";
}

export function renderTokensCss(tokens: Tokens): string {
  const themes = tokens.color.themes;
  const first = themes[0]?.id ?? "";
  const out: string[] = [
    `/* ${tokens.name} — generated from tokens.json by \`pnpm --filter @mcoc/ui tokens\`. Do not edit. */`,
    "",
  ];

  for (const theme of themes) {
    const selector =
      theme.id === first ? `:root,\n[data-theme="${theme.id}"]` : `[data-theme="${theme.id}"]`;
    out.push(`${selector} {`);
    out.push(`  color-scheme: ${theme.id.endsWith("light") ? "light" : "dark"};`);
    for (const token of tokens.color.tokens) {
      out.push(`  --${token.name}: ${colorValue(token, theme.id, first)};`);
    }
    out.push("}", "");
  }

  out.push("@theme static {");
  out.push("  --spacing: 4px;");
  for (const [key, stack] of Object.entries(tokens.type.families)) {
    out.push(`  --font-${key}: ${withVariableFaces(stack)};`);
  }
  for (const group of tokens.type.groups) {
    for (const style of group.styles) {
      const base = `--text-${style.name}`;
      out.push(`  ${base}: ${style.fontSize};`);
      if (style.lineHeight) out.push(`  ${base}--line-height: ${style.lineHeight};`);
      if (style.fontWeight) out.push(`  ${base}--font-weight: ${style.fontWeight};`);
      if (style.letterSpacing) out.push(`  ${base}--letter-spacing: ${style.letterSpacing};`);
    }
  }
  for (const token of tokens.radius.tokens) out.push(`  --${token.name}: ${token.value};`);
  for (const token of tokens.size.tokens) out.push(`  --spacing-${token.name}: ${token.value};`);
  out.push("}", "");

  return out.join("\n");
}
