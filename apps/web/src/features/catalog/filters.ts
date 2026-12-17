import { championClasses, type ChampionClass } from "@mcoc/db/schema";
import { z } from "zod";

const filtersSchema = z.object({
  class: z.enum(championClasses).optional().catch(undefined),
  champion: z
    .string()
    .regex(/^[a-z0-9-]{1,80}$/)
    .optional()
    .catch(undefined),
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

export interface CatalogParams extends CatalogFilters {
  /** Slug of the champion open in the detail dialog. */
  champion?: string | undefined;
}

/** Reads the filters from the URL; anything invalid is ignored rather than failing the page. */
export function parseCatalogFilters(
  params: Record<string, string | string[] | undefined>,
): CatalogParams {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const parsed = filtersSchema.parse({
    class: first(params.class),
    q: first(params.q),
    champion: first(params.champion),
  });
  return { championClass: parsed.class, query: parsed.q, champion: parsed.champion };
}

/** Query string for a filter link, keeping the other filter. */
export function catalogQuery(filters: CatalogParams): Record<string, string> {
  const query: Record<string, string> = {};
  if (filters.championClass) query.class = filters.championClass;
  if (filters.query) query.q = filters.query;
  if (filters.champion) query.champion = filters.champion;
  return query;
}
