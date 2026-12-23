"use client";

import { Button } from "@mcoc/ui/button";
import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";

import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  const router = useRouter();
  return (
    <Button
      size="icon"
      aria-label="Sign out"
      onClick={async () => {
        await authClient.signOut();
        router.refresh();
      }}
    >
      <LogOut aria-hidden />
    </Button>
  );
}
