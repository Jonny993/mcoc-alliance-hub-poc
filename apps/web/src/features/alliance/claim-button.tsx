"use client";

import { Button } from "@mcoc/ui/button";
import { useActionState } from "react";

import { claimAlliance } from "./access-actions";
import type { ActionState } from "./actions";

export function ClaimAllianceButton() {
  const [state, action, pending] = useActionState((_previous: ActionState) => claimAlliance(), {
    ok: false,
  } as ActionState);
  return (
    <form action={action} className="flex flex-col gap-2">
      {!state.ok && state.message && (
        <p role="alert" className="text-small text-danger">
          {state.message}
        </p>
      )}
      <Button type="submit" variant="primary" disabled={pending} className="self-start">
        Claim the alliance
      </Button>
    </form>
  );
}
