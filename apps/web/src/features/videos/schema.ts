import { WAR_NODE_COUNT } from "@mcoc/db/schema";
import { z } from "zod";

const id = z.coerce.number().int().positive();

/** Empty: not said. */
const optional = (min: number, max: number) =>
  z
    .union([z.literal(""), z.coerce.number().int().min(min).max(max)])
    .default("")
    .transform((value) => (value === "" ? null : value));

export const addVideoSchema = z.object({
  link: z.string().trim().min(1, "Paste the YouTube link").max(300),
  defenderId: id,
  counterId: id,
  defenderStars: optional(1, 7),
  defenderRank: optional(1, 6),
  defenderAscension: optional(0, 9),
  counterStars: optional(1, 7),
  counterRank: optional(1, 6),
  counterAscension: optional(0, 9),
  season: optional(1, 999),
  node: z.coerce.number().int().min(1).max(WAR_NODE_COUNT),
  /** Empty: the tier is not said. */
  tier: z
    .union([z.literal(""), z.coerce.number().int().min(1).max(3)])
    .default("")
    .transform((value) => (value === "" ? null : value)),
  description: z.string().trim().max(400).default(""),
  /** The war the video was added from, if any. */
  warId: z
    .union([z.literal(""), id])
    .default("")
    .transform((value) => (value === "" ? null : value)),
});

export const removeVideoSchema = z.object({ videoId: id });

/** Editing keeps the link and the war: the rest can change. */
/** Editing never touches the versions (stars, rank, ascension): the form does not show them. */
export const editVideoSchema = addVideoSchema
  .omit({
    link: true,
    warId: true,
    defenderStars: true,
    defenderRank: true,
    defenderAscension: true,
    counterStars: true,
    counterRank: true,
    counterAscension: true,
  })
  .extend({ videoId: id });
