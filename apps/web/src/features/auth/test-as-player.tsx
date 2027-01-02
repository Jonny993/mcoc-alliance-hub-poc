"use client";

import { Button } from "@mcoc/ui/button";
import { Loader } from "@mcoc/ui/loader";
import { cn } from "@mcoc/ui/lib/cn";
import { FlaskConical } from "lucide-react";
import type { Route } from "next";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { createPortal } from "react-dom";

import { appLoaderVariant } from "@/lib/brand";

import { pageAfterRightsChange } from "./after-rights-change";
import { setTestAsPlayer } from "./player-switch";

/**
 * For the hub admin who also plays: use the app with the rights of the active player only, to see
 * what a member or an officer sees. Off again from the same button.
 */
export function TestAsPlayer({
  on,
  className,
  onDone,
}: {
  on: boolean;
  className?: string | undefined;
  /** Called when the change is done, for a menu to close. */
  onDone?: (() => void) | undefined;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  return (
    <div
      data-tour="test-as-player"
      className={cn("border-line bg-surface flex flex-col gap-2 rounded-md border p-2", className)}
    >
      <div className="min-w-0">
        <p className="text-small text-fg font-semibold">Test as player</p>
        <p className="text-caption text-fg-muted">
          {on
            ? "On: you have only the rights of the player."
            : "Use only the rights of the player."}
        </p>
      </div>
      <Button
        className="w-full"
        variant={on ? "primary" : "secondary"}
        disabled={pending}
        aria-pressed={on}
        onClick={() =>
          startTransition(async () => {
            await setTestAsPlayer(!on);
            const leave = pageAfterRightsChange(pathname);
            if (leave) router.replace(leave as Route);
            else router.refresh();
            onDone?.();
          })
        }
      >
        <FlaskConical aria-hidden /> {on ? "Back to Admin" : "Test"}
      </Button>
      {pending &&
        createPortal(
          <Loader variant={appLoaderVariant} size={120} fullscreen className="bg-bg/80" />,
          document.body,
        )}
    </div>
  );
}
