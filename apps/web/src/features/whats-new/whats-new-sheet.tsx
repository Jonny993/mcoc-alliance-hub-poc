"use client";

import { Button } from "@mcoc/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@mcoc/ui/sheet";
import {
  Clapperboard,
  Megaphone,
  MousePointerClick,
  Navigation,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

import type { WhatsNewIcon, WhatsNewItem } from "./releases";

const icons: Record<WhatsNewIcon, LucideIcon> = {
  news: Megaphone,
  video: Clapperboard,
  tap: MousePointerClick,
  menu: Navigation,
  polish: Sparkles,
  plan: ShieldCheck,
};

/** The sheet with what a release brought: the same one opens by itself and from Settings. */
export function WhatsNewSheet({
  intro,
  items,
  open,
  onOpenChange,
}: {
  intro: string;
  items: WhatsNewItem[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        className="overflow-y-auto"
        // It opens by itself: no button should look already chosen.
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        <SheetTitle>What&apos;s new</SheetTitle>
        <SheetDescription>{intro}</SheetDescription>
        <ul className="flex flex-col gap-4 py-1">
          {items.map(({ icon, title, text }) => {
            const Icon = icons[icon];
            return (
              <li key={title} className="flex items-start gap-3">
                <span className="bg-surface-2 text-accent-ink flex size-10 shrink-0 items-center justify-center rounded-md">
                  <Icon aria-hidden className="size-5" />
                </span>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <p className="text-body text-fg font-semibold">{title}</p>
                  <p className="text-small text-fg-muted">{text}</p>
                </div>
              </li>
            );
          })}
        </ul>
        <div className="mt-1 flex">
          <Button variant="primary" onClick={() => onOpenChange(false)}>
            Got it
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
