"use client";

import { ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@mcoc/ui/button";
import { Spinner } from "@mcoc/ui/loader";

/**
 * Opens an alliance with a full page load on purpose: client navigation keeps the layout around the
 * sections, with the header and menu of the alliance visited before. The installed app has no
 * browser progress bar, so the button shows the wait itself.
 */
export function EnterAllianceButton({ slug }: { slug: string }) {
  const [pending, setPending] = useState(false);
  // Going back can restore this page as it was left.
  useEffect(() => {
    const reset = () => setPending(false);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  return (
    <Button asChild variant="primary">
      <a
        href={`/${slug}/war`}
        aria-busy={pending || undefined}
        onClick={(event) => {
          // A new tab or window leaves this page as it is.
          if (!event.metaKey && !event.ctrlKey && !event.shiftKey) setPending(true);
        }}
      >
        Enter alliance
        <span className="inline-flex size-[18px] items-center justify-center">
          {pending ? <Spinner size={16} label="Loading" current /> : <ArrowRight aria-hidden />}
        </span>
      </a>
    </Button>
  );
}
