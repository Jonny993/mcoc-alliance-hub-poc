import type { CardGeometry, CardLayout, RgbaImage } from "./types";

/**
 * Tells which in-game screen a screenshot shows: the layout that finds the most
 * cards wins. Ties and empty results go to the first layout in the list.
 */
export function detectLayout(
  image: RgbaImage,
  layouts: readonly CardLayout[],
): { layout: CardLayout; cards: CardGeometry[] } | null {
  let best: { layout: CardLayout; cards: CardGeometry[] } | null = null;
  for (const layout of layouts) {
    const cards = layout.detect(image);
    if (cards.length > (best?.cards.length ?? 0)) best = { layout, cards };
  }
  return best;
}
