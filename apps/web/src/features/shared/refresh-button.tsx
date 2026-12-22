"use client";

import { Button } from "@mcoc/ui/button";
import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

/** Reloads the data of the page, for things that change elsewhere (someone accepting an invite). */
export function RefreshButton({ label }: { label: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      aria-label={label}
      title={label}
      loading={pending}
      onClick={() => startTransition(() => router.refresh())}
    >
      {pending ? null : <RefreshCw aria-hidden />}
    </Button>
  );
}
