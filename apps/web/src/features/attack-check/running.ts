import { wars } from "@mcoc/db/schema";
import { sql } from "drizzle-orm";

import { ATTACK_HOURS } from "./rules";

/**
 * The attack of war `w`, in season `s`, is on: it starts when an officer opens the war and ends
 * with its time, with a result or with the next war. A query that uses it names the two tables so.
 */
export const attackRunning = sql`(s.closed_at is null and w.result is null
  and w.created_at > now() - make_interval(hours => ${ATTACK_HOURS})
  and not exists (select 1 from ${wars} o
    where o.season_id = w.season_id and o.number > w.number))`;

/** When the attack of war `w` ends, if nothing ends it before. */
export const attackEndsAt = sql`(w.created_at + make_interval(hours => ${ATTACK_HOURS}))`;
