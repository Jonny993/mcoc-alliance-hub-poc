"use client";

import { Button } from "@mcoc/ui/button";
import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

/**
 * Reloads the data of the page, for things that change elsewhere (someone accepting an invite).
 * With `children` it shows that text, else only the icon. It spins until the server answers.
 */
export function RefreshButton({ label, children }: { label: string; children?: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      aria-label={children ? undefined : label}
      title={label}
      size={children ? "md" : "icon"}
      loading={pending}
      onClick={() => startTransition(() => router.refresh())}
    >
      {pending ? null : <RefreshCw aria-hidden />}
      {children && (pending ? "Checking…" : children)}
    </Button>
  );
}
