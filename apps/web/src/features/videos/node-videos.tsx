"use client";

import { FightVideoCard } from "@mcoc/ui/fight-video-card";

import { AddVideo, type ChampionPick } from "./add-video-dialog";
import type { VideoChampion, VideoView } from "./types";
import { VideoMeta } from "./video-meta";
import { embedUrl, watchUrl } from "./youtube";

const lite = (value: VideoChampion) => ({
  name: value.name,
  championClass: value.championClass,
  imageUrl: value.portraitUrl,
  fallbackImageUrl: value.imageUrl,
});

/**
 * The fight videos of the defender on a war node, this node's first, and the way to add one with
 * the defender, the attacker and the node already filled in.
 */
export function NodeVideos({
  videos,
  champions,
  defenderId,
  counterId,
  node,
  warId,
  season,
}: {
  videos: readonly VideoView[];
  champions: readonly ChampionPick[];
  defenderId: number;
  counterId: number | undefined;
  node: number;
  warId: number;
  /** The season of the war, filled in the add form. */
  season: number;
}) {
  const mine = videos
    .filter((video) => video.defender.id === defenderId)
    .sort((a, b) => Number(b.node === node) - Number(a.node === node));
  return (
    <section aria-label="Fight videos" className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-caption text-fg-muted font-semibold tracking-[0.08em] uppercase">
          Fight videos · {mine.length}
        </h3>
        <AddVideo
          champions={champions}
          defaultSeason={season}
          prefill={{
            defenderId,
            ...(counterId === undefined ? {} : { counterId }),
            node,
            warId,
          }}
        />
      </div>
      {mine.map((video) => {
        const ref = { id: video.youtubeId, startSeconds: video.startSeconds };
        return (
          <FightVideoCard
            key={video.id}
            counter={lite(video.counter)}
            defender={lite(video.defender)}
            embedSrc={embedUrl(ref)}
            watchHref={watchUrl(ref)}
            note={video.description}
            meta={<VideoMeta video={video} />}
          />
        );
      })}
    </section>
  );
}
