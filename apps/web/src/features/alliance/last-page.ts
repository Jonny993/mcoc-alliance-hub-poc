import { isAllianceSection } from "./slug";

/** Cookie with the last alliance page visited on this device. */
export const LAST_PAGE_COOKIE = "last-page";

/** The page to reopen, when the value is an alliance page of this app; anything else is ignored. */
export function lastPage(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const [path = "", query = ""] = value.split("?");
  const match = /^\/[a-z0-9]+\/([a-z]+)(\/season)?$/.exec(path);
  if (!match || !isAllianceSection(match[1]) || !/^[\w=&%.,+-]*$/.test(query)) return undefined;
  return value;
}
