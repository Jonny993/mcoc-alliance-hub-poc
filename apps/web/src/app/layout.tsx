import type { Metadata, Viewport } from "next";
import Script from "next/script";
import type { ReactNode } from "react";

import { defaultTheme } from "@mcoc/ui/themes";

import { themeScript } from "@/features/settings/theme-script";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "MCOC Alliance HUB",
    template: "%s · MCOC Alliance HUB",
  },
  description: "Plan Alliance War with your alliance: rosters, war maps, defense and attack paths.",
  applicationName: "MCOC Alliance HUB",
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
      <body className="bg-bg text-fg min-h-dvh">
        {/* Next.js puts beforeInteractive scripts in <head>, ahead of hydration: no theme flash. */}
        <Script id="theme" strategy="beforeInteractive">
          {themeScript}
        </Script>
        {children}
      </body>
    </html>
  );
}
