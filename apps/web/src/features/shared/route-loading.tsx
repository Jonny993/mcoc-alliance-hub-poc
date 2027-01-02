import { Loader } from "@mcoc/ui/loader";

import { appLoaderVariant } from "@/lib/brand";

import { LoadingSignal } from "./loading-signal";

/**
 * The loader of a section change, from the moment a section is opened until its page is ready.
 * Every section has a `loading.tsx` that returns this, so a new section shows it at once.
 * It is in the middle of the screen, as the launch screen and `PageLoading` are: they follow one
 * another, and the logo must not move. The menus around it stay visible and usable.
 */
export function RouteLoading() {
  return (
    <>
      <Loader
        fullscreen
        variant={appLoaderVariant}
        size={120}
        className="pointer-events-none bg-transparent"
      />
      <LoadingSignal />
    </>
  );
}
