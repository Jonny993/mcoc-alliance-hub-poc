import { clampRect } from "./image";
import { classFromHue } from "./parse";
import type { ChampionClass, Rect, RgbaImage } from "./types";

/** The class icon is drawn in one flat colour: take the average hue of its saturated pixels. */
export function readClassIcon(image: RgbaImage, area: Rect): ChampionClass | null {
  const r = clampRect(area, image);
  let x = 0;
  let y = 0;
  let count = 0;
  for (let j = r.y; j < r.y + r.height; j++) {
    for (let i = r.x; i < r.x + r.width; i++) {
      const p = (j * image.width + i) * 4;
      const R = image.data[p]! / 255;
      const G = image.data[p + 1]! / 255;
      const B = image.data[p + 2]! / 255;
      const max = Math.max(R, G, B);
      const min = Math.min(R, G, B);
      const chroma = max - min;
      if (max < 0.45 || chroma / max < 0.5) continue;
      let hue: number;
      if (max === R) hue = ((G - B) / chroma + 6) % 6;
      else if (max === G) hue = (B - R) / chroma + 2;
      else hue = (R - G) / chroma + 4;
      hue *= 60;
      x += Math.cos((hue * Math.PI) / 180);
      y += Math.sin((hue * Math.PI) / 180);
      count++;
    }
  }
  if (count < 12) return null;
  const hue = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  return classFromHue(hue);
}
