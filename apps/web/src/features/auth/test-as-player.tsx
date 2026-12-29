"use client";

import { Button } from "@mcoc/ui/button";
import { Loader } from "@mcoc/ui/loader";
import { FlaskConical } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { createPortal } from "react-dom";

import { appLoaderVariant } from "@/lib/brand";

import { setTestAsPlayer } from "./player-switch";

/**
 * For the hub admin who also plays: use the app with the rights of the active player only, to see
 * what a member or an officer sees. Off again from the same button.
 */
export function TestAsPlayer({ on }: { on: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <div className="border-line bg-surface flex items-center gap-3 rounded-md border p-2">
      <div className="min-w-0 flex-1">
        <p className="text-small text-fg font-semibold">Test as player</p>
        <p className="text-caption text-fg-muted">
          {on
            ? "On: you have only the rights of the player."
            : "Use only the rights of the player."}
        </p>
      </div>
      <Button
        variant={on ? "primary" : "secondary"}
        disabled={pending}
        aria-pressed={on}
        onClick={() =>
          startTransition(async () => {
            await setTestAsPlayer(!on);
            router.refresh();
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
