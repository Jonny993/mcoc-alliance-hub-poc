"use server";

import { fightVideos, seasons } from "@mcoc/db/schema";
import { and, desc, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { recordChange } from "@/features/activity/record";
import { getAccess, getViewer } from "@/features/auth/access";
import { mayPlan } from "@/features/auth/access-rules";
import { db } from "@/lib/db";

import { addVideoSchema, editVideoSchema, removeVideoSchema } from "./schema";
import { parseYouTube, watchUrl } from "./youtube";

export interface VideoActionState {
  ok: boolean;
  message: string;
}

const BAD_INPUT: VideoActionState = { ok: false, message: "Check the fields and try again." };

/**
 * Asks YouTube whether the video can be embedded (public and not restricted). Only a clear "no"
 * refuses the link: when YouTube cannot be reached the video is accepted.
 */
async function checkEmbeddable(link: string): Promise<boolean> {
  try {
    const response = await fetch(
      `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(link)}`,
      { signal: AbortSignal.timeout(4000) },
    );
    return ![401, 403, 404].includes(response.status);
  } catch {
    return true;
  }
}

/** The season the alliance plays now: the open one, or the latest one. */
async function currentSeasonNumber(allianceId: number): Promise<number | undefined> {
  const [open] = await db()
    .select({ number: seasons.number })
    .from(seasons)
    .where(and(eq(seasons.allianceId, allianceId), isNull(seasons.closedAt)))
    .limit(1);
  if (open) return open.number;
  const [latest] = await db()
    .select({ number: seasons.number })
    .from(seasons)
    .where(eq(seasons.allianceId, allianceId))
    .orderBy(desc(seasons.createdAt))
    .limit(1);
  return latest?.number;
}

/** Any member of the alliance can add a video. */
export async function addFightVideo(
  _previous: VideoActionState,
  formData: FormData,
): Promise<VideoActionState> {
  const parsed = addVideoSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? BAD_INPUT.message };
  }
  const access = await getAccess();
  if (!access) return { ok: false, message: "Sign in to add a video." };
  const input = parsed.data;
  const ref = parseYouTube(input.link);
  if (!ref) return { ok: false, message: "That is not a YouTube link." };
  if (!(await checkEmbeddable(watchUrl(ref)))) {
    return { ok: false, message: "YouTube says this video is private or cannot be shown here." };
  }
  const seasonNumber = await currentSeasonNumber(access.allianceId);
  if (seasonNumber === undefined) {
    return { ok: false, message: "Start a war season first: videos belong to a season." };
  }
  const viewer = await getViewer();
  await db()
    .insert(fightVideos)
    .values({
      allianceId: access.allianceId,
      youtubeId: ref.id,
      startSeconds: ref.startSeconds,
      defenderChampionId: input.defenderId,
      attackerChampionId: input.counterId,
      defenderStars: input.defenderStars,
      defenderRank: input.defenderRank,
      defenderAscension: input.defenderAscension,
      attackerStars: input.counterStars,
      attackerRank: input.counterRank,
      attackerAscension: input.counterAscension,
      node: input.node,
      seasonNumber,
      tier: input.tier,
      description: input.description,
      warId: input.warId,
      addedByUserId: viewer.userId,
      addedByName: viewer.name ?? "",
    });
  await recordChange("videos", `added a fight video for node ${input.node}`, access.allianceId);
  revalidatePath("/", "layout");
  return { ok: true, message: "Video added." };
}

/** The author of a video and the officers can remove it. */
export async function removeFightVideo(
  _previous: VideoActionState,
  formData: FormData,
): Promise<VideoActionState> {
  const parsed = removeVideoSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return BAD_INPUT;
  const access = await getAccess();
  if (!access) return { ok: false, message: "Sign in to remove a video." };
  const [video] = await db()
    .select({ addedByUserId: fightVideos.addedByUserId })
    .from(fightVideos)
    .where(
      and(eq(fightVideos.id, parsed.data.videoId), eq(fightVideos.allianceId, access.allianceId)),
    )
    .limit(1);
  if (!video) return { ok: false, message: "That video no longer exists." };
  const viewer = await getViewer();
  const mine = viewer.userId !== null && video.addedByUserId === viewer.userId;
  if (!mine && !mayPlan(access.role)) {
    return { ok: false, message: "Only the author or an officer can remove a video." };
  }
  await db().delete(fightVideos).where(eq(fightVideos.id, parsed.data.videoId));
  await recordChange("videos", "removed a fight video", access.allianceId);
  revalidatePath("/", "layout");
  return { ok: true, message: "Video removed." };
}

/** The author of a video and the officers can edit it (not the link, season or war). */
export async function editFightVideo(
  _previous: VideoActionState,
  formData: FormData,
): Promise<VideoActionState> {
  const parsed = editVideoSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? BAD_INPUT.message };
  }
  const access = await getAccess();
  if (!access) return { ok: false, message: "Sign in to edit a video." };
  const input = parsed.data;
  const [video] = await db()
    .select({ addedByUserId: fightVideos.addedByUserId })
    .from(fightVideos)
    .where(and(eq(fightVideos.id, input.videoId), eq(fightVideos.allianceId, access.allianceId)))
    .limit(1);
  if (!video) return { ok: false, message: "That video no longer exists." };
  const viewer = await getViewer();
  const mine = viewer.userId !== null && video.addedByUserId === viewer.userId;
  if (!mine && !mayPlan(access.role)) {
    return { ok: false, message: "Only the author or an officer can edit a video." };
  }
  await db()
    .update(fightVideos)
    .set({
      defenderChampionId: input.defenderId,
      attackerChampionId: input.counterId,
      defenderStars: input.defenderStars,
      defenderRank: input.defenderRank,
      defenderAscension: input.defenderAscension,
      attackerStars: input.counterStars,
      attackerRank: input.counterRank,
      attackerAscension: input.counterAscension,
      node: input.node,
      tier: input.tier,
      description: input.description,
    })
    .where(eq(fightVideos.id, input.videoId));
  await recordChange("videos", `edited a fight video for node ${input.node}`, access.allianceId);
  revalidatePath("/", "layout");
  return { ok: true, message: "Video saved." };
}
