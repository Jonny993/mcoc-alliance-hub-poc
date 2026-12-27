import type { NotificationKind } from "@mcoc/db/schema";

/** What a person can choose to receive. Being accepted is not a choice: it comes once. */
export const optionalKinds = ["join-request", "war-plan", "defense-plan"] as const;
export type OptionalKind = (typeof optionalKinds)[number];

export const kindTexts: Record<OptionalKind, { title: string; description: string }> = {
  "join-request": {
    title: "Join requests",
    description: "Somebody used an invite link and waits to be linked.",
  },
  "war-plan": {
    title: "Attack plan",
    description: "An officer shares the plan of your battlegroup.",
  },
  "defense-plan": {
    title: "Defense plan",
    description: "An officer shares the defenders to place.",
  },
};

/** The kinds that can reach somebody: join requests are for who can answer them. */
export function kindsFor(rights: { planner: boolean; player: boolean }): OptionalKind[] {
  return optionalKinds.filter((kind) => (kind === "join-request" ? rights.planner : rights.player));
}

/** The kinds an officer sends by hand. */
export const planKinds = ["war-plan", "defense-plan"] as const satisfies NotificationKind[];
export type PlanKind = (typeof planKinds)[number];
