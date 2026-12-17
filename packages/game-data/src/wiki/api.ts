import { USER_AGENT, WIKI_API } from "./source";

/** A champion page with the categories the importer cares about. */
export interface WikiPage {
  pageid: number;
  title: string;
  categories: string[];
  /** The page's lead image (the champion portrait on champion pages), 256px wide. */
  imageUrl?: string | undefined;
}

interface ApiPage {
  pageid: number;
  title: string;
  categories?: { title: string }[];
  thumbnail?: { source: string };
}

interface ApiResponse {
  continue?: Record<string, string>;
  query?: { pages?: ApiPage[] };
  error?: { code: string; info: string };
}

export const CLASS_CATEGORIES = {
  "Category:Cosmic": "cosmic",
  "Category:Tech": "tech",
  "Category:Mutant": "mutant",
  "Category:Skill": "skill",
  "Category:Science": "science",
  "Category:Mystic": "mystic",
} as const;

export const UNPLAYABLE_CATEGORY = "Category:Unplayable";
/** Trophy champions: some are real champions (Thanos), others are generic recruits (Doombot). */
export const TROPHY_CATEGORY = "Category:Trophy Champion";
export const RARITY_CATEGORIES = { "Category:Tier 7": 7, "Category:Tier 6": 6 } as const;

const WANTED_CATEGORIES = [
  ...Object.keys(CLASS_CATEGORIES),
  UNPLAYABLE_CATEGORY,
  TROPHY_CATEGORY,
  ...Object.keys(RARITY_CATEGORIES),
];

export type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

/** Query string for one page of `Category:Champion` members with the wanted categories. */
export function championQuery(cont: Record<string, string> = {}): URLSearchParams {
  return new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    generator: "categorymembers",
    gcmtitle: "Category:Champion",
    gcmnamespace: "0",
    gcmlimit: "50",
    prop: "categories|pageimages",
    clcategories: WANTED_CATEGORIES.join("|"),
    cllimit: "max",
    piprop: "thumbnail",
    pithumbsize: "256",
    pilimit: "50",
    maxlag: "5",
    ...cont,
  });
}

/**
 * Every page in `Category:Champion`, following the API's continuation and merging
 * categories that arrive in later batches for the same page.
 */
export async function fetchChampionPages(
  fetchImpl: Fetch = fetch,
  { delayMs = 250 }: { delayMs?: number } = {},
): Promise<WikiPage[]> {
  const pages = new Map<number, WikiPage>();
  let cont: Record<string, string> | undefined = {};

  while (cont) {
    const url = `${WIKI_API}?${championQuery(cont).toString()}`;
    const response = await fetchImpl(url, {
      headers: {
        "User-Agent": USER_AGENT,
        "Api-User-Agent": USER_AGENT,
        Accept: "application/json",
      },
    });
    if (!response.ok) throw new Error(`Wiki API answered ${response.status} for ${url}`);
    const body = (await response.json()) as ApiResponse;
    if (body.error) throw new Error(`Wiki API error ${body.error.code}: ${body.error.info}`);

    for (const page of body.query?.pages ?? []) {
      const entry = pages.get(page.pageid) ?? {
        pageid: page.pageid,
        title: page.title,
        categories: [],
      };
      for (const category of page.categories ?? []) {
        if (!entry.categories.includes(category.title)) entry.categories.push(category.title);
      }
      if (page.thumbnail?.source) entry.imageUrl = page.thumbnail.source;
      pages.set(page.pageid, entry);
    }

    cont = body.continue;
    if (cont && delayMs > 0) await new Promise((resolve) => setTimeout(resolve, delayMs));
  }

  return [...pages.values()];
}
