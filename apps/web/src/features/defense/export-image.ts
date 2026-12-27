import { exportLayout, sectionLabels } from "./layout";
import { exportName, type DefenderView } from "./types";

/** The colours of the theme in use, read from the page, so the images look like the app. */
export interface Theme {
  bg: string;
  surface: string;
  surface2: string;
  line: string;
  text: string;
  muted: string;
  accent: string;
  onAccent: string;
  danger: string;
  classes: Record<string, string>;
}

export function readTheme(): Theme {
  const style = getComputedStyle(document.documentElement);
  const read = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
  return {
    bg: read("--bg", "#0E1116"),
    surface: read("--surface", "#161A22"),
    surface2: read("--surface-2", "#1E2330"),
    line: read("--line", "#2A303C"),
    text: read("--text", "#F1F3F8"),
    muted: read("--text-muted", "#8A93A6"),
    accent: read("--accent", "#7C5CFF"),
    onAccent: read("--on-accent", "#FFFFFF"),
    danger: read("--danger", "#FF5A5F"),
    classes: Object.fromEntries(
      ["cosmic", "tech", "mutant", "skill", "science", "mystic"].map((name) => [
        name,
        read(`--class-${name}`, "#8A93A6"),
      ]),
    ),
  };
}
export const TITLE_H = 64;
export const MARGIN = 24;

export function loadImage(url: string): Promise<HTMLImageElement | undefined> {
  return new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => resolve(undefined);
    image.src = url;
  });
}

/** Loads the portrait; the wiki copy is the fallback. A failing image just leaves the initials. */
async function loadPortrait(defender: DefenderView) {
  return (
    (await loadImage(defender.portraitUrl)) ??
    (defender.imageUrl ? await loadImage(defender.imageUrl) : undefined)
  );
}

export function initials(name: string): string {
  const words = name
    .replace(/\(.*?\)/g, "")
    .trim()
    .split(/[\s-]+/)
    .filter(Boolean);
  return (
    words.length > 1 ? `${words[0]![0]}${words[1]![0]}` : (words[0]?.[0] ?? "?")
  ).toUpperCase();
}

export function fit(context: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (context.measureText(text).width <= maxWidth) return text;
  let shortened = text;
  while (shortened.length > 1 && context.measureText(`${shortened}…`).width > maxWidth) {
    shortened = shortened.slice(0, -1);
  }
  return `${shortened}…`;
}

/** What the images need besides the defenders: the global's icon and who carries it. */
export interface ExportOptions {
  /** URL of the global's icon; without it the badge is a plain "G". */
  globalIcon?: string | undefined;
  /** Whether a defender carries the season's global. */
  hasGlobal: (defender: DefenderView) => boolean;
}

interface Prepared {
  theme: Theme;
  portraits: Map<DefenderView, HTMLImageElement | undefined>;
  globalIcon: HTMLImageElement | undefined;
}

async function prepare(
  defenders: readonly DefenderView[],
  options: ExportOptions,
): Promise<Prepared> {
  const [portraits, globalIcon] = await Promise.all([
    Promise.all(
      defenders.map(async (defender) => [defender, await loadPortrait(defender)] as const),
    ),
    options.globalIcon ? loadImage(options.globalIcon) : Promise.resolve(undefined),
  ]);
  return { theme: readTheme(), portraits: new Map(portraits), globalIcon };
}

/** A round portrait with its class ring (red when duplicated) and the global badge on its corner. */
function drawDefender(
  context: CanvasRenderingContext2D,
  defender: DefenderView,
  x: number,
  y: number,
  radius: number,
  duplicate: boolean,
  prepared: Prepared,
  carriesGlobal: boolean,
) {
  const color = duplicate
    ? prepared.theme.danger
    : (prepared.theme.classes[defender.championClass] ?? prepared.theme.muted);
  context.save();
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fillStyle = prepared.theme.surface2;
  context.fill();
  context.clip();
  const portrait = prepared.portraits.get(defender);
  if (portrait) {
    context.drawImage(portrait, x - radius, y - radius, radius * 2, radius * 2);
  } else {
    context.fillStyle = prepared.theme.muted;
    context.font = `700 ${Math.round(radius * 0.6)}px system-ui, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(initials(defender.name), x, y);
  }
  context.restore();
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.lineWidth = duplicate ? 4 : 3;
  context.strokeStyle = color;
  context.stroke();

  if (carriesGlobal) {
    const badge = radius * 0.5;
    const bx = x - radius * 0.72;
    const by = y + radius * 0.72;
    context.save();
    context.beginPath();
    context.arc(bx, by, badge, 0, Math.PI * 2);
    context.fillStyle = prepared.theme.bg;
    context.fill();
    context.clip();
    if (prepared.globalIcon) {
      context.drawImage(prepared.globalIcon, bx - badge, by - badge, badge * 2, badge * 2);
    } else {
      context.fillStyle = prepared.theme.accent;
      context.fillRect(bx - badge, by - badge, badge * 2, badge * 2);
      context.fillStyle = prepared.theme.onAccent;
      context.font = `700 ${Math.round(badge * 1.2)}px system-ui, sans-serif`;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText("G", bx, by);
    }
    context.restore();
    context.beginPath();
    context.arc(bx, by, badge, 0, Math.PI * 2);
    context.lineWidth = 2;
    context.strokeStyle = prepared.theme.bg;
    context.stroke();
  }
}

export function toBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), "image/png");
    } catch {
      resolve(null);
    }
  });
}

/**
 * Writes the title of an image on one line: at full size when it fits, smaller when it is long
 * (two alliance names), and cut with an ellipsis only below the smallest readable size.
 */
export function drawTitle(
  context: CanvasRenderingContext2D,
  title: string,
  x: number,
  y: number,
  maxWidth: number,
) {
  let size = 26;
  context.font = `700 ${size}px system-ui, sans-serif`;
  while (size > 14 && context.measureText(title).width > maxWidth) {
    size -= 1;
    context.font = `700 ${size}px system-ui, sans-serif`;
  }
  context.fillText(fit(context, title, maxWidth), x, y);
}

/**
 * Writes a name under a node: on one line when it fits, otherwise on two lines (split where the
 * second line is most useful), and only the very longest are cut with an ellipsis.
 */
export function drawNodeLabel(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
) {
  context.font = "11px system-ui, sans-serif";
  if (context.measureText(text).width <= maxWidth) {
    context.fillText(text, x, y);
    return;
  }
  context.font = "10px system-ui, sans-serif";
  // The longest start that fits on the first line; the rest goes on the second.
  let cut = text.length;
  while (cut > 1 && context.measureText(text.slice(0, cut)).width > maxWidth) cut -= 1;
  const separator = Math.max(
    text.lastIndexOf("_", cut),
    text.lastIndexOf(" ", cut),
    text.lastIndexOf("-", cut),
  );
  if (separator > cut / 2) cut = separator + 1;
  context.fillText(text.slice(0, cut).trimEnd(), x, y);
  context.fillText(fit(context, text.slice(cut), maxWidth), x, y + 11);
}

/**
 * Draws the defense of one battlegroup as a PNG: the classic map, a portrait on each node with its
 * number and the player who places it (Telegram name first). Duplicated champions get a red ring and
 * champions with the global its badge. Resolves with `null` when the browser cannot produce the image
 * (for example a portrait from another site tainted it).
 */
export async function renderDefenseImage(
  title: string,
  defenders: readonly DefenderView[],
  duplicates: ReadonlySet<number>,
  options: ExportOptions,
): Promise<Blob | null> {
  const layout = exportLayout();
  const width = layout.width + MARGIN * 2;
  const height = layout.height + TITLE_H + MARGIN * 2;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return null;

  const byNode = new Map(defenders.map((defender) => [defender.node, defender]));
  const prepared = await prepare(defenders, options);
  const t = prepared.theme;

  context.fillStyle = t.bg;
  context.fillRect(0, 0, width, height);
  context.fillStyle = t.text;
  context.textBaseline = "top";
  drawTitle(context, title, MARGIN, MARGIN, width - MARGIN * 2);
  context.translate(MARGIN, MARGIN + TITLE_H);

  for (const section of layout.sections) {
    context.fillStyle = t.surface;
    context.strokeStyle = t.line;
    context.lineWidth = 1;
    context.beginPath();
    context.roundRect(section.x, section.y, section.width, section.height, 10);
    context.fill();
    context.stroke();
    context.fillStyle = t.muted;
    context.font = "700 12px system-ui, sans-serif";
    context.textAlign = "left";
    context.textBaseline = "top";
    context.fillText(sectionLabels[section.section].toUpperCase(), section.x + 12, section.y + 8);
  }

  context.strokeStyle = t.line;
  context.lineWidth = 2;
  for (const { x, top, bottom } of layout.dividers) {
    context.beginPath();
    context.moveTo(x, top);
    context.lineTo(x, bottom);
    context.stroke();
  }

  for (const { node, x, y } of layout.nodes) {
    const defender = byNode.get(node);
    if (defender) {
      drawDefender(
        context,
        defender,
        x,
        y,
        layout.radius,
        duplicates.has(defender.championId),
        prepared,
        options.hasGlobal(defender),
      );
    } else {
      context.beginPath();
      context.arc(x, y, layout.radius, 0, Math.PI * 2);
      context.fillStyle = t.surface2;
      context.fill();
      context.lineWidth = 3;
      context.strokeStyle = t.line;
      context.stroke();
    }

    context.textAlign = "center";
    context.textBaseline = "top";
    context.font = "700 13px system-ui, sans-serif";
    context.fillStyle = t.text;
    context.fillText(String(node), x, y + layout.radius + 4);
    if (defender) {
      context.fillStyle = t.muted;
      drawNodeLabel(context, exportName(defender), x, y + layout.radius + 19, 92);
    }
  }

  return toBlob(canvas);
}

const ROW_H = 92;
const MIN_NAME_W = 230;
const MAX_NAME_W = 520;
const NAME_FONT = "700 19px system-ui, sans-serif";
const SLOT_W = 84;
const AVATAR_R = 28;

/**
 * Draws the same defense as a table: one row per player, the name on the left (Telegram name first)
 * and on the right the portraits of their defenders, each with its node number underneath.
 */
export async function renderAssignmentsImage(
  title: string,
  defenders: readonly DefenderView[],
  duplicates: ReadonlySet<number>,
  options: ExportOptions,
): Promise<Blob | null> {
  const players = new Map<number, DefenderView[]>();
  for (const defender of defenders) {
    players.set(defender.memberId, [...(players.get(defender.memberId) ?? []), defender]);
  }
  const rows = [...players.values()]
    .map((list) => list.sort((a, b) => a.node - b.node))
    .sort((a, b) =>
      exportName(a[0]!).localeCompare(exportName(b[0]!), "en", { sensitivity: "base" }),
    );
  const slots = Math.max(5, ...rows.map((row) => row.length));
  // The column is as wide as the longest name needs, so no name is cut.
  const measure = document.createElement("canvas").getContext("2d");
  let nameWidth = MIN_NAME_W;
  if (measure) {
    measure.font = NAME_FONT;
    for (const row of rows) {
      nameWidth = Math.max(
        nameWidth,
        Math.ceil(measure.measureText(exportName(row[0]!)).width) + 40,
      );
    }
  }
  const NAME_W = Math.min(nameWidth, MAX_NAME_W);
  const width = MARGIN * 2 + NAME_W + slots * SLOT_W;
  const height = MARGIN * 2 + TITLE_H + rows.length * (ROW_H + 8) - 8;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return null;
  const prepared = await prepare(defenders, options);
  const t = prepared.theme;

  context.fillStyle = t.bg;
  context.fillRect(0, 0, width, height);
  context.fillStyle = t.text;
  context.textAlign = "left";
  context.textBaseline = "top";
  drawTitle(context, title, MARGIN, MARGIN, width - MARGIN * 2);

  rows.forEach((row, index) => {
    const top = MARGIN + TITLE_H + index * (ROW_H + 8);
    context.fillStyle = index % 2 === 0 ? t.surface : t.surface2;
    context.strokeStyle = t.line;
    context.lineWidth = 1;
    context.beginPath();
    context.roundRect(MARGIN, top, width - MARGIN * 2, ROW_H, 12);
    context.fill();
    context.stroke();

    // Telegram name first; the in-game name and the global count use the space under it.
    const first = row[0]!;
    const shown = exportName(first);
    const details = [
      shown !== first.memberName ? first.memberName : undefined,
      row.some((defender) => options.hasGlobal(defender))
        ? `${row.filter((defender) => options.hasGlobal(defender)).length} with the global`
        : undefined,
    ].filter(Boolean);
    context.textAlign = "left";
    context.textBaseline = "middle";
    context.fillStyle = t.text;
    context.font = NAME_FONT;
    const nameY = details.length > 0 ? top + ROW_H / 2 - 10 : top + ROW_H / 2;
    context.fillText(fit(context, shown, NAME_W - 36), MARGIN + 18, nameY);
    if (details.length > 0) {
      context.fillStyle = t.muted;
      context.font = "13px system-ui, sans-serif";
      context.fillText(
        fit(context, details.join("  ·  "), NAME_W - 36),
        MARGIN + 18,
        top + ROW_H / 2 + 14,
      );
    }

    context.strokeStyle = t.line;
    context.beginPath();
    context.moveTo(MARGIN + NAME_W, top + 14);
    context.lineTo(MARGIN + NAME_W, top + ROW_H - 14);
    context.stroke();

    row.forEach((defender, slot) => {
      const x = MARGIN + NAME_W + SLOT_W * slot + SLOT_W / 2;
      const y = top + 10 + AVATAR_R + 2;
      drawDefender(
        context,
        defender,
        x,
        y,
        AVATAR_R,
        duplicates.has(defender.championId),
        prepared,
        options.hasGlobal(defender),
      );
      context.textAlign = "center";
      context.textBaseline = "top";
      context.font = "700 13px system-ui, sans-serif";
      context.fillStyle = t.text;
      context.fillText(`N${defender.node}`, x, y + AVATAR_R + 5);
    });
  });

  return toBlob(canvas);
}
