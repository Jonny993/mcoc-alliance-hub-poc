"use client";

import { Button } from "@mcoc/ui/button";
import { Sparkles } from "lucide-react";
import { useState } from "react";

import { entryDate } from "./logic";
import type { WhatsNewItem } from "./releases";
import { WhatsNewSheet } from "./whats-new-sheet";

/** Settings: the day of the latest release, and the way to read again what it brought. */
export function VersionRow({
  id,
  intro,
  items,
  build,
}: {
  id: string;
  intro: string;
  items: WhatsNewItem[];
  build: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex items-center justify-between gap-3">
      <p className="text-small text-fg-muted min-w-0">
        <span className="text-fg font-semibold">Updated {entryDate(id)}</span>
        <br />
        Build: {build}
      </p>
      <Button size="sm" className="shrink-0" onClick={() => setOpen(true)}>
        <Sparkles aria-hidden /> What&apos;s new
      </Button>
      <WhatsNewSheet intro={intro} items={items} open={open} onOpenChange={setOpen} />
    </div>
  );
}
