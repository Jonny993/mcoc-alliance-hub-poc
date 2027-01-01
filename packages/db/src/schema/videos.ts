import { sql } from "drizzle-orm";
import { check, index, integer, pgTable, smallint, text, timestamp } from "drizzle-orm/pg-core";

import { alliances } from "./alliance";
import { users } from "./auth";
import { champions } from "./catalog";
import { WAR_NODE_COUNT, wars } from "./war";

/**
 * A fight video of the alliance: a YouTube link with the defender it was filmed against, the node
 * and season that defender stood on, and the counter that won the fight. The video itself stays
 * on YouTube; only the id and the second to start from are kept.
 */
export const fightVideos = pgTable(
  "fight_videos",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    allianceId: integer()
      .notNull()
      .references(() => alliances.id, { onDelete: "cascade" }),
    /** The 11-character YouTube video id. */
    youtubeId: text().notNull(),
    /** Second the video starts at (from `?t=` in the link); 0 for the beginning. */
    startSeconds: integer().notNull().default(0),
    defenderChampionId: integer()
      .notNull()
      .references(() => champions.id, { onDelete: "cascade" }),
    attackerChampionId: integer()
      .notNull()
      .references(() => champions.id, { onDelete: "cascade" }),
    /** The version of each champion in the fight, when known (all optional: the video may not say). */
    defenderStars: smallint(),
    defenderRank: smallint(),
    defenderAscension: smallint(),
    attackerStars: smallint(),
    attackerRank: smallint(),
    attackerAscension: smallint(),
    node: smallint().notNull(),
    /** Season number (72), kept as a number so the video outlives the season row. Optional: most videos never say it. */
    seasonNumber: integer(),
    /** Tier the fight was played in (1 to 3); optional. */
    tier: smallint(),
    /** A few words on how the fight goes; optional. */
    description: text().notNull().default(""),
    /** The war it was added from, if any (for "This war"). */
    warId: integer().references(() => wars.id, { onDelete: "set null" }),
    addedByUserId: text().references(() => users.id, { onDelete: "set null" }),
    addedByName: text().notNull().default(""),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("fight_videos_alliance_defender_idx").on(table.allianceId, table.defenderChampionId),
    check(
      "fight_videos_node_range",
      sql`${table.node} between 1 and ${sql.raw(String(WAR_NODE_COUNT))}`,
    ),
    check("fight_videos_tier_range", sql`${table.tier} is null or ${table.tier} between 1 and 3`),
  ],
);
