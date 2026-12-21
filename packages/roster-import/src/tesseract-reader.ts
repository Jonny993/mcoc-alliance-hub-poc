import { createWorker, PSM, type Worker } from "tesseract.js";
import type { RgbaImage, TextReader } from "./types";

export interface TesseractReaderOptions {
  /** Folder (or URL) that holds `eng.traineddata`(.gz). The app serves its own copy, nothing is fetched from a CDN. */
  langPath: string;
  /** Set when the language file is gzip-compressed (the `@tesseract.js-data/eng` files are). */
  gzip?: boolean;
  /** Where tesseract.js puts its downloaded/cached files in Node. */
  cachePath?: string;
  /** Self-hosted worker script and wasm core, so the browser makes no request to a CDN. */
  workerPath?: string;
  corePath?: string;
}

export interface TesseractReader extends TextReader {
  terminate(): Promise<void>;
}

/** A 24-bit BMP is the simplest image file every OCR engine reads; it avoids needing a PNG encoder. */
export function encodeBmp(image: RgbaImage): Uint8Array {
  const { width, height, data } = image;
  const rowSize = Math.ceil((width * 3) / 4) * 4;
  const out = new Uint8Array(54 + rowSize * height);
  const view = new DataView(out.buffer);
  out[0] = 0x42;
  out[1] = 0x4d;
  view.setUint32(2, out.length, true);
  view.setUint32(10, 54, true);
  view.setUint32(14, 40, true);
  view.setInt32(18, width, true);
  view.setInt32(22, height, true);
  view.setUint16(26, 1, true);
  view.setUint16(28, 24, true);
  view.setUint32(34, rowSize * height, true);
  for (let y = 0; y < height; y++) {
    const dstRow = 54 + (height - 1 - y) * rowSize;
    for (let x = 0; x < width; x++) {
      const s = (y * width + x) * 4;
      const d = dstRow + x * 3;
      out[d] = data[s + 2]!;
      out[d + 1] = data[s + 1]!;
      out[d + 2] = data[s]!;
    }
  }
  return out;
}

export async function createTesseractReader(
  options: TesseractReaderOptions,
): Promise<TesseractReader> {
  const worker: Worker = await createWorker("eng", 1, {
    langPath: options.langPath,
    gzip: options.gzip ?? true,
    ...(options.cachePath ? { cachePath: options.cachePath } : {}),
    ...(options.workerPath ? { workerPath: options.workerPath } : {}),
    ...(options.corePath ? { corePath: options.corePath } : {}),
  });
  let queue: Promise<unknown> = Promise.resolve();
  return {
    read(image, { whitelist, kind = "line" }) {
      const run = async () => {
        await worker.setParameters({
          tessedit_char_whitelist: whitelist,
          tessedit_pageseg_mode: kind === "word" ? PSM.SINGLE_WORD : PSM.SINGLE_LINE,
        });
        const result = await worker.recognize(encodeBmp(image) as never);
        return result.data.text.trim();
      };
      const next = queue.then(run, run);
      queue = next.catch(() => undefined);
      return next;
    },
    async terminate() {
      await worker.terminate();
    },
  };
}

/**
 * Several engines side by side, for callers that read many small pieces and can ask for them all at once.
 * Each engine reads one piece at a time; pieces go to the engines in turn.
 */
export async function createTesseractPool(
  options: TesseractReaderOptions,
  size: number,
): Promise<TesseractReader> {
  const readers = await Promise.all(
    Array.from({ length: Math.max(1, size) }, () => createTesseractReader(options)),
  );
  let next = 0;
  return {
    read: (image, readOptions) => readers[next++ % readers.length]!.read(image, readOptions),
    async terminate() {
      await Promise.all(readers.map((reader) => reader.terminate()));
    },
  };
}
