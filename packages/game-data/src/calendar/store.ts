import { type Database } from "@mcoc/db";
import { gameGlobals, gamePeriods, gameTierSettings } from "@mcoc/db/schema";
import { sql } from "drizzle-orm";

import type { StoredPeriod } from "./announcements";

/** Every period of the calendar that has a date. */
export async function loadPeriods(
  db: Database,
): Promise<(StoredPeriod & { id: number; attackersPerMember: number })[]> {
  const rows = await db.select().from(gamePeriods);
  return rows.flatMap((row) => (row.startsOn ? [{ ...row, startsOn: row.startsOn }] : []));
}

/**
 * Writes periods, matched by number and kind. One that has no globals or bans yet starts with a
 * copy of those of the period before it.
 */
export async function savePeriods(
  db: Database,
  periods: readonly (StoredPeriod & { sourceUrl?: string })[],
): Promise<void> {
  for (const { number, kind, startsOn, endsOn, source, sourceUrl = "" } of periods) {
    await db
      .insert(gamePeriods)
      .values({ number, kind, startsOn, endsOn, source, sourceUrl })
      .onConflictDoUpdate({
        target: [gamePeriods.number, gamePeriods.kind],
        set: { startsOn, endsOn, source, sourceUrl },
      });
  }
  for (const period of periods) await inheritSettings(db, period);
}

/** Copies the globals and the tier settings of the period before into one that has none. */
export async function inheritSettings(
  db: Database,
  { number, kind }: Pick<StoredPeriod, "number" | "kind">,
): Promise<void> {
  const order = number * 2 + (kind === "off_season" ? 1 : 0);
  for (const [table, columns] of [
    [gameGlobals, sql.raw("side, name, tag, champion_ids, lines")],
    [gameTierSettings, sql.raw("tier, fixed_ban_ids, immune_ids")],
  ] as const) {
    await db.execute(sql`
      with target as (
        select id from game_periods where number = ${number} and kind = ${kind}
      ), previous as (
        select p.id from game_periods p
        where p.number * 2 + (p.kind = 'off_season')::int < ${order}
          and exists (select 1 from ${table} x where x.period_id = p.id)
        order by p.number * 2 + (p.kind = 'off_season')::int desc
        limit 1
      )
      insert into ${table} (period_id, ${columns})
      select target.id, ${columns} from target, previous, ${table} source
      where source.period_id = previous.id
        and not exists (select 1 from ${table} y where y.period_id = target.id)`);
  }
}
