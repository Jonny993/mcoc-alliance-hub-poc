import { resolve } from "node:path";

import type { NextConfig } from "next";

// One .env for the whole monorepo: load the repository-root file for local development.
// Variables already set (shell, Vercel, CI) are never overridden.
try {
  process.loadEnvFile(resolve(import.meta.dirname, "../../.env"));
} catch {
  // No root .env file: rely on the environment.
}

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
  },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // When this build was made, shown in Settings.
  env: { BUILD_TIME: new Date().toISOString() },
  poweredByHeader: false,
  typedRoutes: true,
  // Hide the round Next.js dev-tools badge in `next dev` (it covers the bottom bar on a phone).
  devIndicators: false,
  // Open the dev server from a phone on the same network (http://<pc-ip>:3000): without this Next
  // blocks its scripts from other hosts, the page never becomes interactive and only plain links work.
  // Private network ranges only, and only used by `next dev`.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.*.*.*"],
  // Workspace packages are consumed as TypeScript source.
  transpilePackages: ["@mcoc/db", "@mcoc/game-data", "@mcoc/ui", "@mcoc/roster-import"],
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
