"use client";

import { Button } from "@mcoc/ui/button";
import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

/** Loads the page again with the same filters: the log never updates by itself. */
export function RefreshButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      size="icon"
      aria-label="Refresh"
      title="Refresh"
      disabled={pending}
      onClick={() => startTransition(() => router.refresh())}
    >
      <RefreshCw aria-hidden className={pending ? "animate-spin" : undefined} />
    </Button>
  );
}
