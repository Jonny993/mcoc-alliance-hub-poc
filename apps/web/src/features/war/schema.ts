import { MAX_STARS, MAX_WAR_BANS, MIN_STARS, WAR_NODE_COUNT, WAR_RESULTS } from "@mcoc/db/schema";
import { z } from "zod";

const id = z.coerce.number().int().positive();
const tier = z.coerce.number().int().min(1).max(3);
const battlegroup = z.coerce.number().int().min(1).max(3);
const node = z.coerce.number().int().min(1).max(WAR_NODE_COUNT);

/** Champion ids separated by commas. */
const idList = z
  .string()
  .default("")
  .transform((text) => [
    ...new Set(
      text
        .split(",")
        .map(Number)
        .filter((n) => Number.isInteger(n) && n > 0),
    ),
  ]);

const opponent = z.string().trim().max(60);
const opponentTag = z.string().trim().max(10).default("");

/** An empty choice means the outcome is not recorded. */
const result = z
  .enum(["", ...WAR_RESULTS])
  .default("")
  .transform((value) => (value === "" ? null : value));

export const openWarSchema = z.object({
  seasonId: id,
  tier,
  opponent,
  opponentTag,
  previousResult: result,
});

export const updateWarSchema = z.object({
  warId: id,
  tier,
  opponent,
  opponentTag,
  result,
  /** The time left in the game; both empty leave the end as it is. */
  endsInHours: z.union([z.literal(""), z.coerce.number().int().min(0).max(48)]).default(""),
  /** What the two fields held when the form opened, as "hours:minutes". */
  endsInShown: z.string().default(""),
  /** The end typed as a clock time, turned into an instant by the browser; empty when unchanged. */
  endsAt: z.union([z.literal(""), z.iso.datetime()]).default(""),
  /** Use that clock time for the next wars of the alliance too. */
  keepEndTime: z.literal("on").optional(),
  endsInMinutes: z.union([z.literal(""), z.coerce.number().int().min(0).max(59)]).default(""),
  bannedIds: idList.refine((ids) => ids.length <= MAX_WAR_BANS, {
    error: `The opposing alliance bans at most ${MAX_WAR_BANS} champions`,
  }),
});

export const reopenWarSchema = z.object({
  warId: id,
  /** "false" closes a reopened war again. */
  reopen: z.enum(["true", "false"]).transform((value) => value === "true"),
});

export const deleteWarSchema = z.object({ warId: id });

export const tierSettingsSchema = z.object({
  periodId: id,
  tier,
  fixedBanIds: idList,
  immuneIds: idList,
});

/** An empty field means "none"; otherwise an http(s) address. */
const videoUrl = z
  .string()
  .trim()
  .max(500)
  .refine((value) => value === "" || /^https?:\/\/\S+$/i.test(value), {
    error: "The video link must start with http:// or https://",
  });

/**
 * Deaths on a node as JSON, `[{ "championId": 12, "deaths": 2 }]`. Absent: the recorded deaths are
 * left as they are.
 */
const deaths = z
  .string()
  .transform((text, ctx) => {
    try {
      return JSON.parse(text) as unknown;
    } catch {
      ctx.addIssue({ code: "custom", message: "Check the fields and try again." });
      return z.NEVER;
    }
  })
  .pipe(
    z
      .array(
        z.object({
          championId: z.number().int().positive(),
          deaths: z.number().int().min(1).max(99),
        }),
      )
      .max(5)
      .refine((list) => new Set(list.map((entry) => entry.championId)).size === list.length, {
        error: "A champion is listed twice.",
      }),
  )
  .optional();

export const saveWarNodeSchema = z.object({
  warId: id,
  battlegroup,
  node,
  /** Empty: no defender. */
  defenderChampionId: z.coerce.number().int().positive().optional().catch(undefined),
  attackerMemberId: z.coerce.number().int().positive().optional().catch(undefined),
  attackerChampionId: z.coerce.number().int().positive().optional().catch(undefined),
  attackerStars: z.coerce.number().int().min(MIN_STARS).max(MAX_STARS).optional().catch(undefined),
  strategy: z.string().trim().max(2000),
  videoUrl,
  deaths,
});

/** A list sent as JSON in a form field. */
const jsonList = <T extends z.ZodType>(item: T) =>
  z
    .string()
    .transform((text, ctx) => {
      try {
        return JSON.parse(text) as unknown;
      } catch {
        ctx.addIssue({ code: "custom", message: "Check the fields and try again." });
        return z.NEVER;
      }
    })
    .pipe(z.array(item).max(WAR_NODE_COUNT));

/**
 * What changed in the team of one player: champions added and removed, and the nodes they no longer
 * fight on. Whatever is not listed is left as it is.
 */
export const saveWarTeamSchema = z
  .object({
    warId: id,
    battlegroup,
    memberId: id,
    add: jsonList(z.number().int().positive()),
    remove: jsonList(z.number().int().positive()),
    leave: jsonList(node),
  })
  .refine((team) => team.add.length + team.remove.length + team.leave.length > 0, {
    error: "Nothing to save.",
  });

export const clearWarNodeSchema = z.object({ warId: id, battlegroup, node });
export const clearWarBattlegroupSchema = z.object({ warId: id, battlegroup });

/**
 * Quick fill: the defenders picked for a battlegroup as JSON, `[{ "node": 1, "championId": 12 }]`.
 * A null champion clears that node's defender. Nodes that are not listed are left as they are.
 */
export const saveWarDefendersSchema = z.object({
  warId: id,
  battlegroup,
  picks: z
    .string()
    .transform((text, ctx) => {
      try {
        return JSON.parse(text) as unknown;
      } catch {
        ctx.addIssue({ code: "custom", message: "Check the fields and try again." });
        return z.NEVER;
      }
    })
    .pipe(
      z
        .array(z.object({ node, championId: z.number().int().positive().nullable() }))
        .min(1, { error: "Nothing to save." })
        .max(WAR_NODE_COUNT)
        .refine((list) => new Set(list.map((pick) => pick.node)).size === list.length, {
          error: "A node is listed twice.",
        }),
    ),
});

export const startAttackSchema = z.object({ warId: id });

/** The time left in the attack, as the game counts it down. */
export const timeLeftSchema = z
  .object({
    warId: id,
    hours: z.coerce.number().int().min(0).max(48),
    minutes: z.coerce.number().int().min(0).max(59),
  })
  .refine((value) => value.hours + value.minutes > 0, "Type the time left as the game shows it.");
export const recordResultSchema = z.object({ warId: id, result: z.enum(WAR_RESULTS) });
