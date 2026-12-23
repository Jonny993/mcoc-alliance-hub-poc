/** The Marvel Contest of Champions Wiki on Fandom. Text content is licensed under CC BY-SA. */
export const WIKI_SOURCE = "mcoc-wiki";
export const WIKI_ORIGIN = "https://marvel-contestofchampions.fandom.com";
export const WIKI_API = `${WIKI_ORIGIN}/api.php`;
export const WIKI_LICENSE = "CC BY-SA 3.0";

/** Identifies the importer to the wiki, as MediaWiki's API etiquette asks. */
export const USER_AGENT =
  "mcoc-alliance-hub-poc/0.x (https://github.com/Jonny993/mcoc-alliance-hub-poc; champion catalog import)";

export function wikiPageUrl(title: string): string {
  return `${WIKI_ORIGIN}/wiki/${encodeURIComponent(title.replaceAll(" ", "_"))}`;
}
