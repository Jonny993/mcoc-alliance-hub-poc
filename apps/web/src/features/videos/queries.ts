import "server-only";

import { champions, fightVideos } from "@mcoc/db/schema";
import { desc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { getAccess, getViewer } from "@/features/auth/access";
import { mayPlan } from "@/features/auth/access-rules";
import { championPortraitUrl } from "@/lib/assets";
import { db } from "@/lib/db";

import { currentSeasonNumber } from "./season";

import type { VideoChampion, VideoView } from "./types";

const attackers = alias(champions, "attackers");

const lite = (table: typeof champions | typeof attackers) => ({
  id: table.id,
  slug: table.slug,
  name: table.name,
  championClass: table.championClass,
  imageUrl: table.imageUrl,
});

function toChampion(row: {
  id: number;
  slug: string;
  name: string;
  championClass: VideoChampion["championClass"];
  imageUrl: string | null;
}): VideoChampion {
  return {
    id: row.id,
    name: row.name,
    championClass: row.championClass,
    portraitUrl: championPortraitUrl(row.slug),
    imageUrl: row.imageUrl,
  };
}

/** Every fight video of the alliance being looked at, newest first. A few hundred at most: filtered in the browser. */
export async function getFightVideos(): Promise<VideoView[]> {
  const access = await getAccess();
  if (!access) return [];
  const viewer = await getViewer();
  const rows = await db()
    .select({
      video: fightVideos,
      defender: lite(champions),
      counter: lite(attackers),
    })
    .from(fightVideos)
    .innerJoin(champions, eq(champions.id, fightVideos.defenderChampionId))
    .innerJoin(attackers, eq(attackers.id, fightVideos.attackerChampionId))
    .where(eq(fightVideos.allianceId, access.allianceId))
    .orderBy(desc(fightVideos.createdAt));
  const officer = mayPlan(access.role);
  return rows.map(({ video, defender, counter }) => ({
    id: video.id,
    youtubeId: video.youtubeId,
    startSeconds: video.startSeconds,
    defender: toChampion(defender),
    counter: toChampion(counter),
    defenderVersion: {
      stars: video.defenderStars,
      rank: video.defenderRank,
      ascension: video.defenderAscension,
    },
    counterVersion: {
      stars: video.attackerStars,
      rank: video.attackerRank,
      ascension: video.attackerAscension,
    },
    node: video.node,
    seasonNumber: video.seasonNumber,
    tier: video.tier,
    description: video.description,
    addedByName: video.addedByName,
    createdAt: video.createdAt.toISOString(),
    warId: video.warId,
    canRemove: officer || (viewer.userId !== null && video.addedByUserId === viewer.userId),
  }));
}

/** The season the alliance plays now, to fill in the season of a new video. */
export async function getCurrentSeasonNumber(): Promise<number | undefined> {
  const access = await getAccess();
  return access ? currentSeasonNumber(access.allianceId) : undefined;
}
