import type { Metadata, Viewport } from "next";
import Script from "next/script";
import type { ReactNode } from "react";

import { Toaster } from "@mcoc/ui/toast";
import { defaultTheme } from "@mcoc/ui/themes";

import { splashStartupImages } from "@/features/install/splash-sizes";
import { installScript } from "@/features/install/install-script";
import { LaunchSplash } from "@/features/shared/launch-splash";
import { OrientationLock } from "@/features/shared/orientation-lock";
import { KeyboardViewportFix } from "@/features/shared/keyboard-viewport-fix";
import { themeScript } from "@/features/settings/theme-script";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "MCOC Alliance HUB",
    template: "%s · MCOC Alliance HUB",
  },
  description: "Plan Alliance War with your alliance: rosters, war maps, defense and attack paths.",
  applicationName: "MCOC Alliance HUB",
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  // iOS home screen: opens full screen, titled with the app name. A solid black status bar keeps the
  // page below the notch (a translucent one lets sheets and dialogs slide under it).
  appleWebApp: {
    capable: true,
    title: "MCOC Hub",
    statusBarStyle: "black",
    // Launch screen while the app starts (otherwise iOS shows white): one image per screen size.
    startupImage: splashStartupImages,
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Like a native app: no pinch zoom (also stops iOS zooming into focused inputs).
  maximumScale: 1,
  userScalable: false,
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
        <Script id="install" strategy="beforeInteractive">
          {installScript}
        </Script>
        <LaunchSplash />
        <KeyboardViewportFix />
        <OrientationLock />
        {children}
        <Toaster />
      </body>
    </html>
  );
}
