/** @type {import("@commitlint/types").UserConfig} */
const config = {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "scope-enum": [
      2,
      "always",
      [
        "web",
        "ui",
        "db",
        "bot",
        "game-data",
        "config",
        "war",
        "roster",
        "alliance",
        "catalog",
        "auth",
        "deps",
        "release",
      ],
    ],
    "subject-case": [2, "never", ["sentence-case", "start-case", "pascal-case", "upper-case"]],
    "header-max-length": [2, "always", 100],
  },
};

export default config;
