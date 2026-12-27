import { z } from "zod";

export const participationSchema = z.object({
  playsSeason: z.boolean(),
  playsOffSeason: z.boolean(),
});

export const periodSchema = z
  .object({
    number: z.coerce.number({ error: "Number must be a number" }).int().min(1).max(9999),
    kind: z.enum(["season", "off_season"]),
    startsOn: z.iso.date("Enter the day it starts"),
    /** The day the next period starts; empty while nobody said. */
    endsOn: z
      .string()
      .transform((value) => (value === "" ? undefined : value))
      .pipe(z.iso.date("Enter a valid date").optional()),
    attackersPerMember: z.coerce.number().int().min(1).max(5),
  })
  .refine((value) => !value.endsOn || value.startsOn < value.endsOn, {
    path: ["endsOn"],
    error: "The end must come after the start",
  });
