import { Loader } from "@mcoc/ui/loader";

import { appLoaderVariant } from "@/lib/brand";

/**
 * The one loader of the app: the logo in the middle of the window over the dimmed page, from the
 * moment a section is opened until its page is ready. Every section has a `loading.tsx` that
 * returns this, so a new section shows it at once and the logo never moves between pages. Links
 * that stay on one page (`ButtonLink`) draw the same component.
 */
export function RouteLoading() {
  return <Loader variant={appLoaderVariant} size={120} fullscreen className="bg-bg/80" />;
}
