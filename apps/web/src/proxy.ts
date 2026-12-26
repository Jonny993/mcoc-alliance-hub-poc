import { NextResponse, type NextRequest } from "next/server";

import {
  ALLIANCE_COOKIE,
  ALLIANCE_HEADER,
  isAllianceSection,
  reservedSlugs,
} from "@/features/alliance/slug";

/**
 * Tells the app which alliance the address is about (/<slug>/war). It grants nothing: access is
 * checked on every request.
 */
export function proxy(request: NextRequest) {
  const [first, second] = request.nextUrl.pathname.split("/").filter(Boolean);
  const remembered = request.cookies.get(ALLIANCE_COOKIE)?.value;

  // The war season used to be under Admin.
  if (request.nextUrl.pathname.endsWith("/admin/season")) {
    const url = request.nextUrl.clone();
    url.pathname = url.pathname.replace("/admin/season", "/season");
    return NextResponse.redirect(url);
  }

  // Old bookmarks to the pages every alliance shares.
  if (first === "champions" || first === "relics") {
    const url = request.nextUrl.clone();
    url.pathname = `/commons${url.pathname}`;
    return NextResponse.redirect(url);
  }

  // An address without the alliance, e.g. an old bookmark to /war.
  if (isAllianceSection(first)) {
    const url = request.nextUrl.clone();
    url.pathname =
      remembered && /^[a-z0-9]+$/.test(remembered) ? `/${remembered}${url.pathname}` : "/dashboard";
    return NextResponse.redirect(url);
  }

  // /<slug> alone counts too: it redirects to the war plan and must be allowed in.
  const inAlliance =
    second === undefined ? /^[a-z0-9]+$/.test(first ?? "") : isAllianceSection(second);
  const slug = first && inAlliance && !reservedSlugs.has(first) ? first : undefined;
  const headers = new Headers(request.headers);
  headers.delete(ALLIANCE_HEADER);
  if (slug) headers.set(ALLIANCE_HEADER, slug);
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: ["/((?!api|_next|assets|icons).*)"] };
