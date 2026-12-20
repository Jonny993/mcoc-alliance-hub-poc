import type { MetadataRoute } from "next";

/** Web app manifest: lets phones install the app to the home screen and open it without browser bars. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MCOC Alliance HUB",
    short_name: "MCOC Alliance HUB",
    description:
      "Plan Alliance War with your alliance: rosters, war maps, defense and attack paths.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0a0e24",
    theme_color: "#0a0e24",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
