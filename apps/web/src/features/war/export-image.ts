import {
  fit,
  initials,
  drawNodeLabel,
  loadImage,
  MARGIN,
  readTheme,
  TITLE_H,
  toBlob,
  type Theme,
} from "@/features/defense/export-image";
import { exportLayout, sectionLabels } from "@/features/defense/layout";
import { exportName } from "@/features/defense/types";

import { BONUSES_PER_NODE, totalDeaths, type PlayerPlan } from "./rules";
import type { ChampionLite, WarNodeView } from "./types";

/** What the attack images need besides the nodes: bans, the global's icon and who carries it. */
export interface AttackExportOptions {
  /** URL of the global's icon; without it the badge is a plain "G". */
  globalIcon?: string | undefined;
  /** Whether a defender on the enemy side carries the season's defense global. */
  hasGlobal: (defender: ChampionLite) => boolean;
  /** Champions nobody may attack with in this war. */
  banned: readonly ChampionLite[];
}

interface Prepared {
  theme: Theme;
  images: Map<number, HTMLImageElement | undefined>;
  globalIcon: HTMLImageElement | undefined;
}

async function prepare(
  champions: readonly ChampionLite[],
  options: AttackExportOptions,
): Promise<Prepared> {
  const unique = [...new Map(champions.map((c) => [c.id, c])).values()];
  const [images, globalIcon] = await Promise.all([
    Promise.all(
      unique.map(
        async (c) =>
          [
            c.id,
            (await loadImage(c.portraitUrl)) ??
              (c.imageUrl ? await loadImage(c.imageUrl) : undefined),
          ] as const,
      ),
    ),
    options.globalIcon ? loadImage(options.globalIcon) : Promise.resolve(undefined),
  ]);
  return { theme: readTheme(), images: new Map(images), globalIcon };
}

/** A round portrait with a class ring (red when `danger`), or the initials when it has no image. */
function drawRound(
  context: CanvasRenderingContext2D,
  champion: ChampionLite,
  x: number,
  y: number,
  radius: number,
  prepared: Prepared,
  danger = false,
  ring = 3,
) {
  const t = prepared.theme;
  context.save();
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fillStyle = t.surface2;
  context.fill();
  context.clip();
  const image = prepared.images.get(champion.id);
  if (image) {
    context.drawImage(image, x - radius, y - radius, radius * 2, radius * 2);
  } else {
    context.fillStyle = t.muted;
    context.font = `700 ${Math.round(radius * 0.6)}px system-ui, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(initials(champion.name), x, y);
  }
  context.restore();
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.lineWidth = ring;
  context.strokeStyle = danger ? t.danger : (t.classes[champion.championClass] ?? t.muted);
  context.stroke();
}

/** The global's badge on the lower left of a portrait. */
function drawGlobal(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  prepared: Prepared,
) {
  const t = prepared.theme;
  const badge = radius * 0.5;
  const bx = x - radius * 0.72;
  const by = y + radius * 0.72;
  context.save();
  context.beginPath();
  context.arc(bx, by, badge, 0, Math.PI * 2);
  context.fillStyle = t.bg;
  context.fill();
  context.clip();
  if (prepared.globalIcon) {
    context.drawImage(prepared.globalIcon, bx - badge, by - badge, badge * 2, badge * 2);
  } else {
    context.fillStyle = t.accent;
    context.fillRect(bx - badge, by - badge, badge * 2, badge * 2);
    context.fillStyle = t.onAccent;
    context.font = `700 ${Math.round(badge * 1.2)}px system-ui, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("G", bx, by);
  }
  context.restore();
  context.beginPath();
  context.arc(bx, by, badge, 0, Math.PI * 2);
  context.lineWidth = 2;
  context.strokeStyle = t.bg;
  context.stroke();
}

const BAN_R = 18;
const TITLE_FONT = "700 26px system-ui, sans-serif";

/** Height of the "Banned" strip under the title; zero without bans. */
const banStripHeight = (options: AttackExportOptions) =>
  options.banned.length === 0 ? 0 : BAN_R * 2 + 14;

function drawBans(
  context: CanvasRenderingContext2D,
  y: number,
  prepared: Prepared,
  options: AttackExportOptions,
  maxWidth: number,
) {
  if (options.banned.length === 0) return;
  const t = prepared.theme;
  context.textAlign = "left";
  context.textBaseline = "middle";
  context.fillStyle = t.muted;
  context.font = "700 13px system-ui, sans-serif";
  context.fillText("BANNED", MARGIN, y + BAN_R);
  let x = MARGIN + 72 + BAN_R;
  for (const champion of options.banned) {
    if (x + BAN_R > MARGIN + maxWidth) break;
    drawRound(context, champion, x, y + BAN_R, BAN_R, prepared, true, 2);
    x += BAN_R * 2 + 8;
  }
}

/**
 * Draws the attack of one battlegroup as a PNG: the classic map with the opposing defender in each
 * circle (its global at the lower left), the champion we attack with at the lower right, the node
 * number and the attacker's name (Telegram first) underneath, and the banned champions on top.
 */
export async function renderAttackMapImage(
  title: string,
  nodes: readonly WarNodeView[],
  conflicts: ReadonlySet<number>,
  options: AttackExportOptions,
): Promise<Blob | null> {
  const layout = exportLayout();
  const bansH = banStripHeight(options);
  const width = layout.width + MARGIN * 2;
  const top = MARGIN + TITLE_H + bansH;
  const height = layout.height + top + MARGIN;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return null;

  const byNode = new Map(nodes.map((n) => [n.node, n]));
  const champions = [
    ...options.banned,
    ...nodes.flatMap((n) => [n.defender, n.attacker?.champion]),
  ].filter((c): c is ChampionLite => c !== undefined);
  const prepared = await prepare(champions, options);
  const t = prepared.theme;

  context.fillStyle = t.bg;
  context.fillRect(0, 0, width, height);
  context.fillStyle = t.text;
  context.font = TITLE_FONT;
  context.textAlign = "left";
  context.textBaseline = "top";
  context.fillText(title, MARGIN, MARGIN);
  drawBans(context, MARGIN + TITLE_H - 6, prepared, options, layout.width);
  context.translate(MARGIN, top);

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
  for (const { x, top: from, bottom } of layout.dividers) {
    context.beginPath();
    context.moveTo(x, from);
    context.lineTo(x, bottom);
    context.stroke();
  }

  const r = layout.radius;
  for (const { node, x, y } of layout.nodes) {
    const entry = byNode.get(node);
    const conflict = conflicts.has(node);
    if (entry?.defender) {
      drawRound(context, entry.defender, x, y, r, prepared, conflict);
      if (options.hasGlobal(entry.defender)) drawGlobal(context, x, y, r, prepared);
    } else {
      context.beginPath();
      context.arc(x, y, r, 0, Math.PI * 2);
      context.fillStyle = t.surface2;
      context.fill();
      context.lineWidth = 3;
      context.setLineDash(entry?.attacker ? [6, 4] : []);
      context.strokeStyle = conflict ? t.danger : t.line;
      context.stroke();
      context.setLineDash([]);
    }
    if (entry?.attacker) {
      const cr = r * 0.46;
      const cx = x + r * 0.72;
      const cy = y + r * 0.72;
      drawRound(context, entry.attacker.champion, cx, cy, cr, prepared, conflict, 2);
    }

    context.textAlign = "center";
    context.textBaseline = "top";
    context.font = "700 13px system-ui, sans-serif";
    context.fillStyle = t.text;
    context.fillText(String(node), x, y + r + 4);
    if (entry?.attacker?.memberName) {
      context.fillStyle = conflict ? t.danger : t.muted;
      drawNodeLabel(
        context,
        exportName({
          telegramName: entry.attacker.telegramName,
          memberName: entry.attacker.memberName,
        }),
        x,
        y + r + 19,
        92,
      );
    }
  }

  return toBlob(canvas);
}

const CROSS = 7;
const CROSS_GAP = 3;
const CROSSES_W = BONUSES_PER_NODE * CROSS + (BONUSES_PER_NODE - 1) * CROSS_GAP;

/** One cross per attack bonus, centred on `y`: red once a death took it, faded while it is left. */
function drawCrosses(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  deaths: number,
  theme: Theme,
) {
  context.save();
  context.lineCap = "round";
  for (let index = 0; index < BONUSES_PER_NODE; index += 1) {
    const lost = index < deaths;
    const left = x + index * (CROSS + CROSS_GAP);
    context.globalAlpha = lost ? 1 : 0.4;
    context.strokeStyle = lost ? theme.danger : theme.muted;
    context.lineWidth = lost ? 2.5 : 1.5;
    context.beginPath();
    context.moveTo(left, y - CROSS / 2);
    context.lineTo(left + CROSS, y + CROSS / 2);
    context.moveTo(left + CROSS, y - CROSS / 2);
    context.lineTo(left, y + CROSS / 2);
    context.stroke();
  }
  context.restore();
}

const ROW_H = 104;
const MIN_NAME_W = 230;
const MAX_NAME_W = 520;
const NAME_FONT = "700 19px system-ui, sans-serif";
const SLOT_W = 84;
const AVATAR_R = 28;

/**
 * Draws the plan as a table: one row per player with fights, the name (Telegram first) and path on
 * the left and, in node order, the champion they attack with, its node number, and the opposing
 * defender in a small circle at the lower right. Nodes where somebody died get the crosses above the portrait.
 */
export async function renderAttackPlayersImage(
  title: string,
  plans: readonly PlayerPlan[],
  limit: number,
  options: AttackExportOptions,
): Promise<Blob | null> {
  const rows = plans
    .filter((plan) => plan.nodes.length > 0)
    .sort((a, b) =>
      exportName({ telegramName: a.telegramName, memberName: a.name }).localeCompare(
        exportName({ telegramName: b.telegramName, memberName: b.name }),
        "en",
        { sensitivity: "base" },
      ),
    );
  const slots = Math.max(3, ...rows.map((row) => row.nodes.length));
  const measure = document.createElement("canvas").getContext("2d");
  let nameWidth = MIN_NAME_W;
  let titleWidth = 0;
  if (measure) {
    measure.font = TITLE_FONT;
    titleWidth = Math.ceil(measure.measureText(title).width);
    measure.font = NAME_FONT;
    for (const row of rows) {
      nameWidth = Math.max(
        nameWidth,
        Math.ceil(
          measure.measureText(exportName({ telegramName: row.telegramName, memberName: row.name }))
            .width,
        ) + 40,
      );
    }
  }
  const nameW = Math.min(nameWidth, MAX_NAME_W);
  const bansH = banStripHeight(options);
  // A long title (two alliance names) widens the image rather than being cut.
  const width = MARGIN * 2 + Math.max(nameW + slots * SLOT_W, titleWidth);
  const top0 = MARGIN + TITLE_H + bansH;
  const height = top0 + Math.max(1, rows.length) * (ROW_H + 8) - 8 + MARGIN;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return null;

  const champions = [
    ...options.banned,
    ...rows.flatMap((row) => row.nodes.flatMap((n) => [n.defender, n.attacker?.champion])),
  ].filter((c): c is ChampionLite => c !== undefined);
  const prepared = await prepare(champions, options);
  const t = prepared.theme;

  context.fillStyle = t.bg;
  context.fillRect(0, 0, width, height);
  context.fillStyle = t.text;
  context.font = TITLE_FONT;
  context.textAlign = "left";
  context.textBaseline = "top";
  context.fillText(title, MARGIN, MARGIN);
  drawBans(context, MARGIN + TITLE_H - 6, prepared, options, width - MARGIN * 2);

  rows.forEach((row, index) => {
    const top = top0 + index * (ROW_H + 8);
    const problem = row.overLimit || row.conflicts.size > 0;
    context.fillStyle = index % 2 === 0 ? t.surface : t.surface2;
    context.strokeStyle = problem ? t.danger : t.line;
    context.lineWidth = problem ? 2 : 1;
    context.beginPath();
    context.roundRect(MARGIN, top, width - MARGIN * 2, ROW_H, 12);
    context.fill();
    context.stroke();

    const shown = exportName({ telegramName: row.telegramName, memberName: row.name });
    const details = [
      shown !== row.name ? row.name : undefined,
      row.path ? `Path ${row.path}` : "No path",
    ].filter(Boolean);
    const warning = row.overLimit
      ? `More than ${limit} different champions`
      : row.conflicts.size > 0
        ? "Route breaks"
        : undefined;
    context.textAlign = "left";
    context.textBaseline = "middle";
    context.fillStyle = t.text;
    context.font = NAME_FONT;
    context.fillText(fit(context, shown, nameW - 36), MARGIN + 18, top + ROW_H / 2 - 20);
    context.fillStyle = t.muted;
    context.font = "13px system-ui, sans-serif";
    context.fillText(
      fit(context, details.join("  ·  "), nameW - 36),
      MARGIN + 18,
      top + ROW_H / 2 + 4,
    );
    if (warning) {
      context.fillStyle = t.danger;
      context.fillText(fit(context, warning, nameW - 36), MARGIN + 18, top + ROW_H / 2 + 24);
    }

    context.strokeStyle = t.line;
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(MARGIN + nameW, top + 14);
    context.lineTo(MARGIN + nameW, top + ROW_H - 14);
    context.stroke();

    row.nodes.forEach((entry, slot) => {
      const x = MARGIN + nameW + SLOT_W * slot + SLOT_W / 2;
      // Room above the portrait for the crosses, as on the map.
      const y = top + 22 + AVATAR_R;
      const conflict = row.conflicts.has(entry.node);
      drawRound(context, entry.attacker!.champion, x, y, AVATAR_R, prepared, conflict);
      if (entry.defender) {
        const dr = AVATAR_R * 0.46;
        drawRound(
          context,
          entry.defender,
          x + AVATAR_R * 0.72,
          y + AVATAR_R * 0.72,
          dr,
          prepared,
          false,
          2,
        );
        if (options.hasGlobal(entry.defender)) drawGlobal(context, x, y, AVATAR_R, prepared);
      }
      context.textAlign = "center";
      context.textBaseline = "top";
      context.font = "700 13px system-ui, sans-serif";
      context.fillStyle = conflict ? t.danger : t.text;
      context.fillText(`N${entry.node}`, x, y + AVATAR_R + 5);
      const deaths = totalDeaths(entry.deaths);
      if (deaths > 0) {
        const middle = y - AVATAR_R - 8;
        context.beginPath();
        context.roundRect(x - CROSSES_W / 2 - 6, middle - 7, CROSSES_W + 12, 14, 7);
        context.fillStyle = t.bg;
        context.fill();
        drawCrosses(context, x - CROSSES_W / 2, middle, deaths, t);
      }
    });
  });

  return toBlob(canvas);
}
