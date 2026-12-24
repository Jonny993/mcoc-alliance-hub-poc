import { ImageResponse } from "next/og";

import { isSplashSize, SPLASH_BACKGROUND } from "@/features/install/splash-sizes";

/**
 * iOS launch image of the home-screen app: only the dark background, so iOS never shows white
 * while the app starts. The animated logo follows at once from the launch splash of the page.
 * Only the sizes in `splashDevices` are rendered.
 */
export function GET(request: Request): Response {
  const { searchParams } = new URL(request.url);
  const width = Number(searchParams.get("w"));
  const height = Number(searchParams.get("h"));
  if (!isSplashSize(width, height)) {
    return new Response("Unknown size", { status: 404 });
  }

  return new ImageResponse(
    <div
      style={{ width: "100%", height: "100%", display: "flex", background: SPLASH_BACKGROUND }}
    />,
    {
      width,
      height,
      headers: { "Cache-Control": "public, max-age=31536000, immutable" },
    },
  );
}
