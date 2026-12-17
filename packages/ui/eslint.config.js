import { base } from "@mcoc/config/eslint/base";
import storybook from "eslint-plugin-storybook";
import globals from "globals";

export default [
  ...base,
  { ignores: ["storybook-static/**"] },
  {
    files: ["src/**/*.{ts,tsx}", ".storybook/**/*.{ts,tsx}"],
    languageOptions: { globals: globals.browser },
  },
  ...storybook.configs["flat/recommended"],
  {
    // Lint-staged runs ESLint from the repository root: point the rule at this package's manifest.
    files: [".storybook/main.ts"],
    rules: {
      "storybook/no-uninstalled-addons": [
        "error",
        { packageJsonLocation: `${import.meta.dirname}/package.json` },
      ],
    },
  },
];
