import { USER_AGENT, WIKI_API } from "./source";

/** A champion page with the categories the importer cares about. */
export interface WikiPage {
  pageid: number;
  title: string;
  categories: string[];
  /** The page's lead image (the champion portrait on champion pages): 256px wide, or the original file with `original: true`. */
  imageUrl?: string | undefined;
  /** The infobox `ascendable` flag: true/false, or null when the page does not say. */
  ascendable?: boolean | null | undefined;
  /** Usage notes from the page's "Mechanics" and "Champion Summary" sections. */
  usage?: UsageNotes | undefined;
}

/** How a champion plays, from the wiki (CC BY-SA). Each part is plain text or null. */
export interface UsageNotes {
  mechanics: string | null;
  attacker: string | null;
  defender: string | null;
}

interface ApiPage {
  pageid: number;
  title: string;
  categories?: { title: string }[];
  thumbnail?: { source: string };
  original?: { source: string };
  images?: { title: string }[];
  imageinfo?: { url: string }[];
  revisions?: { slots?: { main?: { content?: string } } }[];
}

/**
 * Reads the infobox `|ascendable = Yes/No` line of a champion page. The wiki writes it in any case
 * and sometimes with a note ("Yes (store)"); a missing or unclear value gives null.
 */
export function parseAscendable(wikitext: string | undefined): boolean | null {
  const value = /^\s*\|\s*ascendable\s*=\s*([^\n|]*)/im.exec(wikitext ?? "")?.[1]?.trim();
  if (!value) return null;
  if (/^yes\b/i.test(value)) return true;
  if (/^no\b/i.test(value)) return false;
  return null;
}

/** Wiki markup to plain text: links keep their label, templates, tags and quote marks go. */
function cleanWikitext(markup: string): string {
  return markup
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<ref[^>]*\/>|<ref[^>]*>[\s\S]*?<\/ref>/gi, "")
    .replace(/\{\{[^{}]*\}\}/g, "")
    .replace(/\[\[(?:File|Image|Category):[^\]]*\]\]/gi, "")
    .replace(/\[\[([^\]|]*)\|([^\]]*)\]\]/g, "$2")
    .replace(/\[\[([^\]]*)\]\]/g, "$1")
    .replace(/\[https?:\/\/\S+\s+([^\]]*)\]/g, "$1")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/'{2,}/g, "")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .filter((line) => line.length > 0)
    .map((line) => {
      const depth = /^\*+/.exec(line)?.[0].length ?? 0;
      return depth > 0 ? `${"*".repeat(depth)} ${line.slice(depth).trim()}` : line;
    })
    .join("\n");
}

/** Body of a wikitext section (`==Title==` or `===Title===`), up to the next heading of any level. */
function sectionBody(wikitext: string, title: string): string | null {
  const heading = new RegExp(`^(=+)\\s*${title}\\s*\\1\\s*$`, "im").exec(wikitext);
  if (!heading) return null;
  const rest = wikitext.slice(heading.index + heading[0].length);
  const next = /^=+[^=\n].*=+\s*$/m.exec(rest);
  const text = cleanWikitext(next ? rest.slice(0, next.index) : rest);
  return text.length > 0 ? text : null;
}

/** Reads the usage sections of a champion page; a missing or empty section gives null. */
export function parseUsageNotes(wikitext: string | undefined): UsageNotes {
  const text = wikitext ?? "";
  return {
    mechanics: sectionBody(text, "Mechanics"),
    attacker: sectionBody(text, "Attacker Summary"),
    defender: sectionBody(text, "Defender Summary"),
  };
}

interface SearchResponse {
  query?: { search?: { title: string }[] };
}

export interface ApiResponse {
  continue?: Record<string, string>;
  query?: { pages?: ApiPage[]; categorymembers?: { title: string }[] };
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
/** A champion has a "Tier N" category for every rarity it can reach, up to its highest. */
export const RARITY_CATEGORIES = {
  "Category:Tier 7": 7,
  "Category:Tier 6": 6,
  "Category:Tier 5": 5,
  "Category:Tier 4": 4,
  "Category:Tier 3": 3,
  "Category:Tier 2": 2,
  "Category:Tier 1": 1,
} as const;

export type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

/** Query string for one page of `Category:Champion` members with all their visible categories. */
export function championQuery(
  cont: Record<string, string> = {},
  { original = false }: { original?: boolean } = {},
): URLSearchParams {
  return new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    generator: "categorymembers",
    gcmtitle: "Category:Champion",
    gcmnamespace: "0",
    gcmlimit: "50",
    prop: "categories|pageimages|revisions",
    rvprop: "content",
    rvslots: "main",
    clshow: "!hidden",
    cllimit: "max",
    ...(original ? { piprop: "original" } : { piprop: "thumbnail", pithumbsize: "256" }),
    pilimit: "50",
    maxlag: "5",
    ...cont,
  });
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Longest wait between two attempts, whatever the wiki asks for. */
const MAX_RETRY_WAIT_MS = 30_000;

export interface RetryOptions {
  /** Tries in all, the first included. */
  attempts?: number;
  /** Waits; replaced in tests. */
  sleep?: (ms: number) => Promise<unknown>;
}

/**
 * How long to wait before asking again: what the wiki's `Retry-After` header says (in seconds), or
 * a growing pause when it says nothing, never more than half a minute.
 */
export function retryWaitMs(response: Response, attempt: number): number {
  const asked = Number(response.headers.get("Retry-After"));
  const wanted = Number.isFinite(asked) && asked > 0 ? asked * 1000 : 2000 * 2 ** attempt;
  return Math.min(wanted, MAX_RETRY_WAIT_MS);
}

/**
 * One call of the wiki API. When the wiki is busy (`maxlag` error, or a 429/503 answer) it asks
 * again after the pause it wants, a few times, so a short overload does not stop an import.
 */
export async function getJson(
  fetchImpl: Fetch,
  params: URLSearchParams,
  { attempts = 5, sleep = pause }: RetryOptions = {},
): Promise<ApiResponse> {
  const url = `${WIKI_API}?${params.toString()}`;
  for (let attempt = 0; ; attempt++) {
    const response = await fetchImpl(url, {
      headers: {
        "User-Agent": USER_AGENT,
        "Api-User-Agent": USER_AGENT,
        Accept: "application/json",
      },
    });
    const busyStatus = response.status === 429 || response.status === 503;
    if (!response.ok && !busyStatus) {
      throw new Error(`Wiki API answered ${response.status} for ${url}`);
    }
    const body = busyStatus ? undefined : ((await response.json()) as ApiResponse);
    const busy = busyStatus || body?.error?.code === "maxlag";
    if (busy && attempt + 1 < attempts) {
      await sleep(retryWaitMs(response, attempt));
      continue;
    }
    if (!body) throw new Error(`Wiki API answered ${response.status} for ${url}`);
    if (body.error) throw new Error(`Wiki API error ${body.error.code}: ${body.error.info}`);
    return body;
  }
}

/**
 * Names of the subcategories of a wiki category, without the "Category:" prefix.
 * The wiki groups champion categories under `Category:Ability` and `Category:Champion Tags`.
 */
export async function fetchSubcategories(
  parent: string,
  fetchImpl: Fetch = fetch,
  { delayMs = 250 }: { delayMs?: number } = {},
): Promise<string[]> {
  const names: string[] = [];
  let cont: Record<string, string> | undefined = {};
  while (cont) {
    const body = await getJson(
      fetchImpl,
      new URLSearchParams({
        action: "query",
        format: "json",
        formatversion: "2",
        list: "categorymembers",
        cmtitle: parent,
        cmtype: "subcat",
        cmlimit: "max",
        maxlag: "5",
        ...cont,
      }),
    );
    for (const member of body.query?.categorymembers ?? [])
      names.push(member.title.replace(/^Category:/, ""));
    cont = body.continue;
    if (cont && delayMs > 0) await pause(delayMs);
  }
  return names;
}

/**
 * Every page in `Category:Champion`, following the API's continuation and merging
 * categories that arrive in later batches for the same page.
 */
export async function fetchChampionPages(
  fetchImpl: Fetch = fetch,
  { delayMs = 250, original = false }: { delayMs?: number; original?: boolean } = {},
): Promise<WikiPage[]> {
  const pages = new Map<number, WikiPage>();
  let cont: Record<string, string> | undefined = {};

  while (cont) {
    const url = `${WIKI_API}?${championQuery(cont, { original }).toString()}`;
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
      const image = original ? page.original?.source : page.thumbnail?.source;
      if (image) entry.imageUrl = image;
      const content = page.revisions?.[0]?.slots?.main?.content;
      if (content !== undefined) {
        entry.ascendable = parseAscendable(content);
        entry.usage = parseUsageNotes(content);
      }
      pages.set(page.pageid, entry);
    }

    cont = body.continue;
    if (cont && delayMs > 0) await pause(delayMs);
  }

  return [...pages.values()];
}

/**
 * Original-size lead image of each page title, or of the first file on the page whose name
 * matches `fileHint` when the page has no lead image. Used to back up the class icons.
 */
export async function fetchOriginalImage(
  titles: string[],
  fileHint: RegExp,
  fetchImpl: Fetch = fetch,
): Promise<{ title: string; url: string } | null> {
  for (const title of titles) {
    const lead = await getJson(
      fetchImpl,
      new URLSearchParams({
        action: "query",
        format: "json",
        formatversion: "2",
        titles: title,
        prop: "pageimages|images",
        piprop: "original",
        imlimit: "max",
        maxlag: "5",
      }),
    );
    const page = lead.query?.pages?.[0];
    if (!page) continue;
    if (page.original?.source) return { title, url: page.original.source };
    const file = page.images?.find((image) => fileHint.test(image.title));
    if (!file) continue;
    const url = await fileUrl(file.title, fetchImpl);
    if (url) return { title: file.title, url };
  }
  // No class page had it: search the wiki's files (namespace 6) for a matching name.
  const query = titles[0] ?? "";
  const search = (await getJson(
    fetchImpl,
    new URLSearchParams({
      action: "query",
      format: "json",
      formatversion: "2",
      list: "search",
      srsearch: `${query} class icon`,
      srnamespace: "6",
      srlimit: "20",
      maxlag: "5",
    }),
  )) as SearchResponse;
  for (const hit of search.query?.search ?? []) {
    if (!fileHint.test(hit.title) || !/\.(png|jpe?g|webp|gif)$/i.test(hit.title)) continue;
    const url = await fileUrl(hit.title, fetchImpl);
    if (url) return { title: hit.title, url };
  }
  return null;
}

async function fileUrl(fileTitle: string, fetchImpl: Fetch): Promise<string | undefined> {
  const info = await getJson(
    fetchImpl,
    new URLSearchParams({
      action: "query",
      format: "json",
      formatversion: "2",
      titles: fileTitle,
      prop: "imageinfo",
      iiprop: "url",
      maxlag: "5",
    }),
  );
  return info.query?.pages?.[0]?.imageinfo?.[0]?.url;
}
