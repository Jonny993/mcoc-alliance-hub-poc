import { tourFlag, tourIds } from "../src/features/guide/tours";

/** Where the app under test runs: the origin whose storage the tests start with. */
export const e2eBaseURL =
  process.env.E2E_BASE_URL ?? `http://localhost:${Number(process.env.E2E_PORT ?? 3100)}`;

/**
 * Every tour (both roles) as already seen on this device, as the app keeps it when it is open
 * without sign-in: a tour starts by itself and its overlay would cover what the tests click.
 */
export const seenTours = tourIds.flatMap((id) =>
  (["member", "officer"] as const).map((role) => ({
    name: `mcoc-tour-seen:device:${tourFlag(id, role)}`,
    value: "1",
  })),
);
