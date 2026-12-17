// semantic-release: versions and changelogs come only from main (docs/process/release.md).
/** @type {import("semantic-release").GlobalConfig} */
const config = {
  branches: ["main"],
  tagFormat: "v${version}",
  plugins: [
    ["@semantic-release/commit-analyzer", { preset: "conventionalcommits" }],
    ["@semantic-release/release-notes-generator", { preset: "conventionalcommits" }],
    [
      "@semantic-release/github",
      {
        // Releases only: no comments or labels on issues and pull requests.
        successComment: false,
        failComment: false,
        releasedLabels: false,
      },
    ],
  ],
};

export default config;
