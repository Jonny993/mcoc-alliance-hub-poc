import { MAX_STARS, MIN_STARS, WAR_NODE_COUNT } from "@mcoc/db/schema";
import { z } from "zod";

const id = z.coerce.number().int().positive();
const battlegroup = z.coerce.number().int().min(1).max(3);
const node = z.coerce.number().int().min(1).max(WAR_NODE_COUNT);

export const createWarSchema = z.object({
  tier: z.coerce.number().int().min(1).max(3),
  name: z
    .string()
    .trim()
    .max(60, "The name can have at most 60 characters")
    .transform((value) => (value === "" ? undefined : value))
    .optional(),
});

export const warIdSchema = z.object({ warId: id });

export const placeDefenderSchema = z.object({
  warId: id,
  battlegroup,
  node,
  memberId: id,
  championId: id,
  stars: z.coerce.number().int().min(MIN_STARS).max(MAX_STARS),
  /** Set after the user confirmed saving a champion that is already on another node. */
  confirmDuplicate: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => value === "true"),
});

export const removeDefenderSchema = z.object({ warId: id, battlegroup, node });
export const clearBattlegroupSchema = z.object({ warId: id, battlegroup });

export const addBanSchema = z.object({
  warId: id,
  championId: id,
  fixed: z.enum(["true", "false"]).transform((value) => value === "true"),
});
export const removeBanSchema = z.object({ warId: id, championId: id });
