/** Shortest screen side, in CSS pixels, from which a device counts as a tablet (Android's rule). */
const TABLET_MIN_SIDE = 600;

export function preferredOrientation(width: number, height: number): "portrait" | "landscape" {
  return Math.min(width, height) >= TABLET_MIN_SIDE ? "landscape" : "portrait";
}
