import { wars } from "@mcoc/db/schema";
import { sql } from "drizzle-orm";

import { ATTACK_HOURS, ATTACK_START_DELAY_MINUTES } from "./rules";

/**
 * The attack of war `w`, in season `s`, is on: from when it starts until `attack_ends_at`, a
 * result or the next war. It starts an hour after matchmaking, unless a time was stored for it, so
 * nobody has to say it started. Wars opened before the two times were stored count 44 hours from
 * when they were opened. A query that uses it names the two tables so.
 */
export const attackRunning = sql`(s.closed_at is null and w.result is null
  and case
    when w.attack_ends_at is null then w.created_at > now() - make_interval(hours => ${ATTACK_HOURS})
    else coalesce(w.attack_started_at,
      w.matchmaking_at + make_interval(mins => ${ATTACK_START_DELAY_MINUTES})) <= now()
      and w.attack_ends_at > now()
  end
  and not exists (select 1 from ${wars} o
    where o.season_id = w.season_id and o.number > w.number))`;

/** When the attack of war `w` ends, if nothing ends it before. */
export const attackEndsAt = sql`coalesce(w.attack_ends_at, w.created_at + make_interval(hours => ${ATTACK_HOURS}))`;
