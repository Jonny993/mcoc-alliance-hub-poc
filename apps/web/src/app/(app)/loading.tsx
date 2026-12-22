import { Loader } from "@mcoc/ui/loader";

import { appLoaderVariant } from "@/lib/brand";

/** Shown inside the shell while a page of the app loads. */
export default function Loading() {
  return <Loader variant={appLoaderVariant} size={120} />;
}
