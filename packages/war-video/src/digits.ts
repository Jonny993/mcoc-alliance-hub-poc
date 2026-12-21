import { prepareForOcr, type RgbaImage, type TextReader } from "@mcoc/roster-import";

import type { Oval } from "./types";

/** Highest node number of a war map. */
export const MAX_NODE = 50;

/** Height of the number, in pixels, that the OCR engine likes best. */
const TARGET_HEIGHT = 56;

/**
 * Reads the number inside an oval. Returns null when the engine reads nothing sensible, which is
 * normal for an oval half hidden by another element: the voting over many frames absorbs that.
 */
export async function readNodeNumber(
  image: RgbaImage,
  oval: Oval,
  reader: TextReader,
): Promise<number | null> {
  const height = oval.width * 0.5;
  const rect = {
    x: oval.x - oval.width * 0.33,
    y: oval.y - height * 0.36,
    width: oval.width * 0.66,
    height: height * 0.72,
  };
  const scale = TARGET_HEIGHT / rect.height;
  const text = await reader.read(prepareForOcr(image, rect, scale, 14), {
    whitelist: "0123456789",
    kind: "word",
  });
  return parseNodeNumber(text);
}

export function parseNodeNumber(text: string): number | null {
  const digits = text.replace(/\D/g, "");
  if (digits.length === 0 || digits.length > 2) return null;
  const value = Number(digits);
  return value >= 1 && value <= MAX_NODE ? value : null;
}
