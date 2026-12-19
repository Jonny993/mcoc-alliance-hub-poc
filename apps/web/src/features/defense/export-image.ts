import { exportLayout, sectionLabels } from "./layout";
import type { DefenderView } from "./types";

const classColors: Record<string, string> = {
  cosmic: "#22B8CF",
  tech: "#4C7DFF",
  mutant: "#F2C230",
  skill: "#E5484D",
  science: "#3DBE6B",
  mystic: "#A970FF",
};
const DANGER = "#FF5A5F";
const TITLE_H = 64;
const MARGIN = 24;

function loadImage(url: string): Promise<HTMLImageElement | undefined> {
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

function initials(name: string): string {
  const words = name
    .replace(/\(.*?\)/g, "")
    .trim()
    .split(/[\s-]+/)
    .filter(Boolean);
  return (
    words.length > 1 ? `${words[0]![0]}${words[1]![0]}` : (words[0]?.[0] ?? "?")
  ).toUpperCase();
}

function fit(context: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (context.measureText(text).width <= maxWidth) return text;
  let shortened = text;
  while (shortened.length > 1 && context.measureText(`${shortened}…`).width > maxWidth) {
    shortened = shortened.slice(0, -1);
  }
  return `${shortened}…`;
}

/**
 * Draws the defense of one battlegroup as a PNG: the classic map, a portrait on each node with its
 * number and the player who places it. Duplicated champions get a red ring. Resolves with `null`
 * when the browser cannot produce the image (for example a portrait from another site tainted it).
 */
export async function renderDefenseImage(
  title: string,
  defenders: readonly DefenderView[],
  duplicates: ReadonlySet<number>,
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
  const portraits = new Map(
    await Promise.all(
      defenders.map(async (defender) => [defender.node, await loadPortrait(defender)] as const),
    ),
  );

  context.fillStyle = "#0E1116";
  context.fillRect(0, 0, width, height);
  context.fillStyle = "#F1F3F8";
  context.font = "700 26px system-ui, sans-serif";
  context.textBaseline = "top";
  context.fillText(title, MARGIN, MARGIN);
  context.translate(MARGIN, MARGIN + TITLE_H);

  for (const section of layout.sections) {
    context.fillStyle = "#161A22";
    context.strokeStyle = "#2A303C";
    context.lineWidth = 1;
    context.beginPath();
    context.roundRect(section.x, section.y, section.width, section.height, 10);
    context.fill();
    context.stroke();
    context.fillStyle = "#8A93A6";
    context.font = "700 12px system-ui, sans-serif";
    context.textAlign = "left";
    context.textBaseline = "top";
    context.fillText(sectionLabels[section.section].toUpperCase(), section.x + 12, section.y + 8);
  }

  for (const { node, x, y } of layout.nodes) {
    const defender = byNode.get(node);
    const color = defender
      ? duplicates.has(defender.championId)
        ? DANGER
        : (classColors[defender.championClass] ?? "#8A93A6")
      : "#2A303C";
    context.save();
    context.beginPath();
    context.arc(x, y, layout.radius, 0, Math.PI * 2);
    context.fillStyle = "#1E2330";
    context.fill();
    context.clip();
    const portrait = portraits.get(node);
    if (portrait) {
      context.drawImage(
        portrait,
        x - layout.radius,
        y - layout.radius,
        layout.radius * 2,
        layout.radius * 2,
      );
    } else if (defender) {
      context.fillStyle = "#8A93A6";
      context.font = "700 18px system-ui, sans-serif";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(initials(defender.name), x, y);
    }
    context.restore();
    context.beginPath();
    context.arc(x, y, layout.radius, 0, Math.PI * 2);
    context.lineWidth = defender && duplicates.has(defender.championId) ? 4 : 3;
    context.strokeStyle = color;
    context.stroke();

    context.textAlign = "center";
    context.textBaseline = "top";
    context.font = "700 13px system-ui, sans-serif";
    context.fillStyle = "#F1F3F8";
    context.fillText(String(node), x, y + layout.radius + 4);
    if (defender) {
      context.font = "11px system-ui, sans-serif";
      context.fillStyle = "#A9B1C3";
      context.fillText(fit(context, defender.memberName, 88), x, y + layout.radius + 19);
    }
  }

  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), "image/png");
    } catch {
      resolve(null);
    }
  });
}
