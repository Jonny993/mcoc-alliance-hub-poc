import { ImageResponse } from "next/og";

import { isSplashSize, SPLASH_BACKGROUND } from "@/features/install/splash-sizes";

/**
 * iOS launch image of the home-screen app: the logo centred on the dark background, like the
 * Android launch screen the manifest produces. Only the sizes in `splashDevices` are rendered.
 */
export async function GET(request: Request): Promise<Response> {
  const { searchParams, origin } = new URL(request.url);
  const width = Number(searchParams.get("w"));
  const height = Number(searchParams.get("h"));
  if (!isSplashSize(width, height)) {
    return new Response("Unknown size", { status: 404 });
  }

  const icon = await fetch(`${origin}/icons/icon-512.png`);
  if (!icon.ok) return new Response("Icon unavailable", { status: 502 });
  const src = `data:image/png;base64,${Buffer.from(await icon.arrayBuffer()).toString("base64")}`;
  const logo = Math.round(Math.min(width, height) * 0.5);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: SPLASH_BACKGROUND,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- rendered to a PNG, not shown in a page */}
      <img src={src} width={logo} height={logo} alt="" />
    </div>,
    {
      width,
      height,
      headers: { "Cache-Control": "public, max-age=31536000, immutable" },
    },
  );
}
