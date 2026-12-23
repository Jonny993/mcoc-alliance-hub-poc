import { Loader } from "@mcoc/ui/loader";

import { appLoaderVariant } from "@/lib/brand";

/**
 * The one loader of a section change: the logo in the content area, a little above the middle
 * (the place it has always had), from the moment a section is opened until its page is ready.
 * Every section has a `loading.tsx` that returns this, so a new section shows it at once and the
 * logo never moves between pages.
 */
export function RouteLoading() {
  return <Loader variant={appLoaderVariant} size={120} />;
}
