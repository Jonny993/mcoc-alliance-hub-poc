import { championClasses, type ChampionClass } from "@mcoc/db/schema";
import { z } from "zod";

const filtersSchema = z.object({
  class: z.enum(championClasses).optional().catch(undefined),
  q: z
    .string()
    .trim()
    .max(60)
    .optional()
    .catch(undefined)
    .transform((value) => (value ? value : undefined)),
});

export interface CatalogFilters {
  championClass?: ChampionClass | undefined;
  query?: string | undefined;
}

/** Reads the filters from the URL; anything invalid is ignored rather than failing the page. */
export function parseCatalogFilters(
  params: Record<string, string | string[] | undefined>,
): CatalogFilters {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const parsed = filtersSchema.parse({ class: first(params.class), q: first(params.q) });
  return { championClass: parsed.class, query: parsed.q };
}

/** Query string for a filter link, keeping the other filter. */
export function catalogQuery(filters: CatalogFilters): Record<string, string> {
  const query: Record<string, string> = {};
  if (filters.championClass) query.class = filters.championClass;
  if (filters.query) query.q = filters.query;
  return query;
}
