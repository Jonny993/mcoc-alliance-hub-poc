import { MAX_STARS, MIN_STARS, WAR_NODE_COUNT } from "@mcoc/db/schema";
import { z } from "zod";

const id = z.coerce.number().int().positive();
const battlegroup = z.coerce.number().int().min(1).max(3);
const node = z.coerce.number().int().min(1).max(WAR_NODE_COUNT);

/** An empty date field means "not set". */
const optionalDate = z
  .string()
  .trim()
  .transform((value) => (value === "" ? undefined : value))
  .pipe(z.iso.date("Enter a valid date").optional());

const seasonFields = {
  startsOn: optionalDate,
  endsOn: optionalDate,
  plannedWars: z.coerce
    .number({ error: "Wars must be a number" })
    .int("Wars must be a whole number")
    .min(1, "A season has at least 1 war")
    .max(60, "A season has at most 60 wars"),
  attackersPerMember: z.coerce
    .number({ error: "Attackers must be a number" })
    .int("Attackers must be a whole number")
    .min(1, "An attacker brings at least 1 champion")
    .max(5, "An attacker brings at most 5 champions")
    .default(3),
};

const datesInOrder = (value: { startsOn?: string | undefined; endsOn?: string | undefined }) =>
  !value.startsOn || !value.endsOn || value.startsOn <= value.endsOn;
const datesMessage = { path: ["endsOn"], error: "The end cannot be before the start" };

export const startSeasonSchema = z
  .object({
    kind: z.enum(["season", "off_season"]),
    number: z.coerce.number({ error: "Number must be a number" }).int().min(1).max(9999),
    ...seasonFields,
  })
  .refine(datesInOrder, datesMessage);

export const updateSeasonSchema = z
  .object({
    seasonId: id,
    kind: z.enum(["season", "off_season"]),
    number: z.coerce.number({ error: "Number must be a number" }).int().min(1).max(9999),
    ...seasonFields,
  })
  .refine(datesInOrder, datesMessage);

export const deleteSeasonSchema = z.object({ seasonId: id });

export const globalSchema = z
  .object({
    seasonId: id,
    side: z.enum(["attack", "defense"]),
    name: z.string().trim().min(1, "Give the global a name").max(120),
    /** Optional: champions can be picked by hand instead. */
    tag: z.string().trim().max(80).default(""),
    /** Champion ids picked by hand, comma separated. */
    championIds: z
      .string()
      .default("")
      .transform((text) => [
        ...new Set(
          text
            .split(",")
            .map(Number)
            .filter((n) => Number.isInteger(n) && n > 0),
        ),
      ]),
    /** One effect per line. */
    lines: z
      .string()
      .max(4000)
      .transform((text) =>
        text
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean),
      ),
  })
  .refine((data) => data.tag !== "" || data.championIds.length > 0, {
    message: "Pick the champions it applies to, or enter a tag",
    path: ["championIds"],
  });

export const removeGlobalSchema = z.object({ seasonId: id, side: z.enum(["attack", "defense"]) });

export const placeDefenderSchema = z.object({
  seasonId: id,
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

export const removeDefenderSchema = z.object({ seasonId: id, battlegroup, node });
export const clearBattlegroupSchema = z.object({ seasonId: id, battlegroup });

export const importDefenseSchema = z.object({
  seasonId: id,
  sourceSeasonId: id,
  /** A battlegroup number, or `all`. */
  scope: z.enum(["all", "1", "2", "3"]),
});
