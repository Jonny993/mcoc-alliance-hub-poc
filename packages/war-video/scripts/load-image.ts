import sharp from "sharp";
import type { RgbaImage } from "@mcoc/roster-import";

/** Decodes any image file into raw RGBA pixels (Node only; the browser uses a canvas). */
export async function loadImage(path: string): Promise<RgbaImage> {
  const { data, info } = await sharp(path)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { width: info.width, height: info.height, data: new Uint8Array(data) };
}
