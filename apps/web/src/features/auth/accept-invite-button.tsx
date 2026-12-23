"use client";

import { Button } from "@mcoc/ui/button";
import { useActionState } from "react";

import { acceptInvite } from "@/features/alliance/access-actions";
import type { ActionState } from "@/features/alliance/actions";

export function AcceptInviteButton({ token }: { token: string }) {
  const [state, action, pending] = useActionState((_previous: ActionState) => acceptInvite(token), {
    ok: false,
  } as ActionState);
  return (
    <form action={action} className="flex flex-col gap-2">
      {state.message && (
        <p role="alert" className="text-small text-danger">
          {state.message}
        </p>
      )}
      <Button type="submit" variant="primary" disabled={pending}>
        Join the alliance
      </Button>
    </form>
  );
}
