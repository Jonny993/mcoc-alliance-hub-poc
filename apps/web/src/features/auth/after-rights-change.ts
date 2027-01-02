/**
 * Switching player, or testing as a player, changes what the person may see. A page their new
 * rights do not allow would now say "not found": leave it for where the alliance opens.
 */
const plannerPage = /^\/([^/]+)\/(members|season|stats|admin)(\/|$)/;

export function pageAfterRightsChange(pathname: string): string | null {
  const alliancePage = plannerPage.exec(pathname);
  if (alliancePage) return `/${alliancePage[1]}`;
  if (pathname.startsWith("/commons/game-settings") || pathname.startsWith("/activity")) return "/";
  return null;
}
