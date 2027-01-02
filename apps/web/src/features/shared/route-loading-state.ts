/**
 * Whether the loader of a section change is on screen, so that what answers a tap (the blinking
 * menu icon) can last exactly as long as it. `RouteLoading` reports itself through `LoadingSignal`.
 */
let active = 0;
const listeners = new Set<() => void>();

export function setRouteLoading(on: boolean): void {
  active = Math.max(0, active + (on ? 1 : -1));
  for (const listener of [...listeners]) listener();
}

export const isRouteLoading = (): boolean => active > 0;

export function subscribeRouteLoading(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
