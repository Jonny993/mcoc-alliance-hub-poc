"use client";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@mcoc/ui/accordion";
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
 * The fight videos of the defender on this war node, in one accordion (closed at first), and the
 * way to add one with the defender, the attacker and the node already filled in.
 */
export function NodeVideos({
  videos,
  champions,
  defenderId,
  counterId,
  node,
  warId,
}: {
  videos: readonly VideoView[];
  champions: readonly ChampionPick[];
  defenderId: number;
  counterId: number | undefined;
  node: number;
  warId: number;
}) {
  const mine = videos.filter((video) => video.defender.id === defenderId && video.node === node);
  return (
    <Accordion type="single" collapsible aria-label="Fight videos">
      <AccordionItem value="videos">
        <AccordionTrigger
          action={
            <AddVideo
              champions={champions}
              prefill={{
                defenderId,
                ...(counterId === undefined ? {} : { counterId }),
                node,
                warId,
                lock: ["defender", "node"],
              }}
            />
          }
        >
          Fight videos · {mine.length}
        </AccordionTrigger>
        <AccordionContent className="flex flex-col gap-2">
          {mine.length === 0 && <p>No videos for this node yet.</p>}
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
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
