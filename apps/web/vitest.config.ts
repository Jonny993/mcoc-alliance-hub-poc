import { fileURLToPath } from "node:url";

import { baseVitestConfig } from "@mcoc/config/vitest";
import { mergeConfig } from "vitest/config";

export default mergeConfig(baseVitestConfig, {
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "server-only": fileURLToPath(new URL("./test/server-only.ts", import.meta.url)),
    },
  },
});
