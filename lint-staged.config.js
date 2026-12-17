/** @type {import("lint-staged").Configuration} */
const config = {
  "*.{js,mjs,cjs,ts,tsx}": [
    "prettier --write",
    "eslint --fix --no-warn-ignored --flag v10_config_lookup_from_file",
  ],
  "*.{json,md,yml,yaml,css}": ["prettier --write"],
};

export default config;
