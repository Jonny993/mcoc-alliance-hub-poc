import { readFileSync, writeFileSync } from "node:fs";

import { renderTokensCss, type Tokens } from "../src/tokens/render.ts";

const source = new URL("../src/tokens/tokens.json", import.meta.url);
const target = new URL("../src/styles/tokens.css", import.meta.url);

const tokens = JSON.parse(readFileSync(source, "utf8")) as Tokens;
writeFileSync(target, renderTokensCss(tokens));
console.warn(`Wrote ${target.pathname}`);
