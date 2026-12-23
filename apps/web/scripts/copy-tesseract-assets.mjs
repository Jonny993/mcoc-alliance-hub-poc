/* eslint-disable no-console */
// Copies the OCR engine used by the roster import into public/tesseract, so the browser loads it from
// this site and nothing is fetched from a CDN. The files come from node_modules (open source, not
// committed): worker script, WebAssembly core (LSTM builds only) and the English language data.
import { copyFileSync, existsSync, mkdirSync, realpathSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const target = resolve(here, "../public/tesseract");

// Packages are found through their folders: their "exports" do not expose package.json.
const rosterImport = realpathSync(join(here, "../node_modules/@mcoc/roster-import"));
const tesseract = realpathSync(join(rosterImport, "node_modules/tesseract.js"));
const core = realpathSync(join(tesseract, "../tesseract.js-core"));
const language = realpathSync(join(rosterImport, "node_modules/@tesseract.js-data/eng"));

const files = [
  [join(tesseract, "dist/worker.min.js"), "worker.min.js"],
  ...["tesseract-core-lstm", "tesseract-core-simd-lstm", "tesseract-core-relaxedsimd-lstm"].flatMap(
    (name) => [[join(core, `${name}.wasm.js`), `${name}.wasm.js`]],
  ),
  [join(language, "4.0.0_best_int/eng.traineddata.gz"), "eng.traineddata.gz"],
];

mkdirSync(target, { recursive: true });
for (const [from, name] of files) {
  if (!existsSync(from)) throw new Error(`Missing OCR file: ${from}`);
  copyFileSync(from, join(target, name));
}
console.log(`Copied ${files.length} OCR files to public/tesseract`);
