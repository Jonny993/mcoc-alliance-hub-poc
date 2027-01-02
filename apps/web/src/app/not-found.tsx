import { Button } from "@mcoc/ui/button";
import { Logo } from "@mcoc/ui/logo";
import { Home } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { appLogoVariant } from "@/lib/brand";

export const metadata: Metadata = { title: "Page not found" };

/** The page for an address that does not exist, in the look of the app. */
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col items-center justify-center gap-4 p-6 text-center">
      <Logo variant={appLogoVariant} size={56} />
      <h1 className="heading text-fg text-title font-bold break-words">Page not found</h1>
      <p className="text-body text-fg-muted">The page could not be found. Go back to the Home.</p>
      <Button asChild variant="primary">
        <Link href="/">
          <Home aria-hidden />
          Go to Home
        </Link>
      </Button>
    </main>
  );
}
