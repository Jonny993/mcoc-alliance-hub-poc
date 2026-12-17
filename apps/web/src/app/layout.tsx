import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import { defaultTheme } from "@mcoc/ui/themes";

import { themeScript } from "@/features/settings/theme-script";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "MCOC Alliance Hub",
    template: "%s · MCOC Alliance Hub",
  },
  description: "Plan Alliance War with your alliance: rosters, war maps, defense and attack paths.",
  applicationName: "MCOC Alliance Hub",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0a0e24",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    // The inline script may switch data-theme before hydration: that difference is expected.
    <html lang="en" data-theme={defaultTheme} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="bg-bg text-fg min-h-dvh">{children}</body>
    </html>
  );
}
