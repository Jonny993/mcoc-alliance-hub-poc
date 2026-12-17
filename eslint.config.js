import { base } from "@mcoc/config/eslint/base";

// Root-level files only; each workspace has its own eslint.config.js.
export default [...base, { ignores: ["apps/**", "packages/**", "docs/**"] }];
