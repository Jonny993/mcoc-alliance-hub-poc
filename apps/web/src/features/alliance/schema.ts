import {
  BATTLEGROUPS,
  MAX_ALLIANCE_MEMBERS,
  MEMBERS_PER_BATTLEGROUP,
  memberRoles,
  type Battlegroup,
} from "@mcoc/db/schema";
import { z } from "zod";

import { reservedSlugs, toSlug } from "./slug";

const name = (label: string) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(40, `${label} is too long (40 characters at most)`);

export const allianceInputSchema = z.object({
  name: name("Alliance name"),
  tag: z
    .string()
    .trim()
    .min(1, "The tag is required")
    .max(10, "The tag is too long (10 characters at most)")
    .refine((tag) => toSlug(tag) !== "", "The tag needs at least one letter or number")
    .refine((tag) => !reservedSlugs.has(toSlug(tag)), "That tag is reserved"),
});

/** Telegram handle as typed: an optional leading "@" is dropped; empty means "not set". */
const telegramName = z
  .string()
  .trim()
  .max(40, "Telegram name is too long (40 characters at most)")
  .transform((value) => value.replace(/^@+/, "") || undefined)
  .optional();

export const memberInputSchema = z.object({
  inGameName: name("In-game name"),
  telegramName,
  battlegroup: z.coerce
    .number()
    .int()
    .refine((value): value is Battlegroup => (BATTLEGROUPS as readonly number[]).includes(value), {
      error: "Pick battlegroup 1, 2 or 3",
    }),
  role: z.enum(memberRoles, { error: "Pick a role" }),
});

export type MemberInput = z.infer<typeof memberInputSchema>;

export const memberIdSchema = z.coerce.number().int().positive();

/** Members per battlegroup, from a list of members. */
export function countByBattlegroup(
  members: readonly { battlegroup: number }[],
): Record<Battlegroup, number> {
  const counts: Record<Battlegroup, number> = { 1: 0, 2: 0, 3: 0 };
  for (const member of members) {
    if (member.battlegroup in counts) counts[member.battlegroup as Battlegroup] += 1;
  }
  return counts;
}

export interface LimitCheck {
  ok: boolean;
  message?: string;
}

/**
 * Whether one more member fits in a battlegroup. `members` is the current list; when a member is
 * moved, pass its id as `movingId` so it is not counted twice.
 */
export function checkLimits(
  members: readonly { id: number; battlegroup: number }[],
  battlegroup: Battlegroup,
  movingId?: number,
): LimitCheck {
  const others = members.filter((member) => member.id !== movingId);
  if (others.length >= MAX_ALLIANCE_MEMBERS) {
    return { ok: false, message: `The alliance is full (${MAX_ALLIANCE_MEMBERS} members).` };
  }
  if (countByBattlegroup(others)[battlegroup] >= MEMBERS_PER_BATTLEGROUP) {
    return {
      ok: false,
      message: `Battlegroup ${battlegroup} is full (${MEMBERS_PER_BATTLEGROUP} members).`,
    };
  }
  return { ok: true };
}

export const roleLabels: Record<(typeof memberRoles)[number], string> = {
  officer: "Officer",
  member: "Member",
};
