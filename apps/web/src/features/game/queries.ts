import { appMeta } from "@mcoc/db/schema";
import { eq } from "drizzle-orm";
import { cache } from "react";

import { db } from "@/lib/db";

import { parseAscensionLimits, type AscensionLimits } from "./limits";

export const ASCENSION_LIMITS_KEY = "game.ascension_limits";

export const getAscensionLimits = cache(async (): Promise<AscensionLimits> => {
  const [row] = await db()
    .select({ value: appMeta.value })
    .from(appMeta)
    .where(eq(appMeta.key, ASCENSION_LIMITS_KEY))
    .limit(1);
  return parseAscensionLimits(row?.value);
});
