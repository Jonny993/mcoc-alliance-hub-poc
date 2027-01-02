"use client";

import { Button } from "@mcoc/ui/button";
import { Logo } from "@mcoc/ui/logo";
import { RefreshCw } from "lucide-react";
import Link from "next/link";

import { appLogoVariant } from "@/lib/brand";

/** What shows when a page breaks while it loads, in the look of the app. */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col items-center justify-center gap-4 p-6 text-center">
      <Logo variant={appLogoVariant} size={56} />
      <h1 className="heading text-fg text-title font-bold break-words">Something went wrong</h1>
      <p className="text-body text-fg-muted">
        The page could not be shown. Try again or go back to the Home.
      </p>
      <div className="flex gap-2">
        <Button variant="primary" onClick={reset}>
          <RefreshCw aria-hidden />
          Try again
        </Button>
        <Button asChild>
          <Link href="/">Home</Link>
        </Button>
      </div>
    </main>
  );
}
