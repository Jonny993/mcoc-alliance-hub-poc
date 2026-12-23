import { RouteLoading } from "@/features/shared/route-loading";

/** Fallback for anything below the shell that has no loading screen of its own. */
export default function Loading() {
  return <RouteLoading />;
}
