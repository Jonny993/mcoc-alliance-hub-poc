// @ts-check
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier";
import tseslint from "typescript-eslint";

import { base } from "./base.js";

/**
 * ESLint flat config for Next.js apps: base rules plus Next.js, React,
 * React Hooks, jsx-a11y and Core Web Vitals rules.
 */
export const next = tseslint.config(...base, ...nextVitals, ...nextTs, prettier, {
  ignores: ["next-env.d.ts"],
});

export default next;
