"use client";

import { ActionButton } from "@mcoc/ui/action-button";
import { Badge } from "@mcoc/ui/badge";
import { ChampionPortrait } from "@mcoc/ui/champion-portrait";
import { Chip, ChipCount } from "@mcoc/ui/chip";
import { ConfirmDialog } from "@mcoc/ui/confirm-dialog";
import { FightVideoCard } from "@mcoc/ui/fight-video-card";
import { useActionState, useState, startTransition } from "react";

import { removeFightVideo, type VideoActionState } from "./actions";
import type { VideoChampion, VideoView } from "./types";
import { embedUrl, watchUrl } from "./youtube";

const initial: VideoActionState = { ok: false, message: "" };

const champion = (value: VideoChampion) => ({
  name: value.name,
  championClass: value.championClass,
  imageUrl: value.portraitUrl,
  fallbackImageUrl: value.imageUrl,
});

function ago(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days < 1) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  return `${Math.floor(days / 30)} mo ago`;
}

/** The videos filmed against one defender, with a chip for each node it stood on. */
export function DefenderVideos({
  defender,
  videos,
  addButton,
}: {
  defender: VideoChampion;
  videos: VideoView[];
  /** The add dialog, with this defender filled in. */
  addButton: React.ReactNode;
}) {
  const [node, setNode] = useState<number | null>(null);
  const [removing, setRemoving] = useState<VideoView | null>(null);
  const [, remove, pending] = useActionState(async (previous: VideoActionState, data: FormData) => {
    const result = await removeFightVideo(previous, data);
    setRemoving(null);
    return result;
  }, initial);

  const nodes = [...new Set(videos.map((video) => video.node))].sort((a, b) => a - b);
  const shown = node === null ? videos : videos.filter((video) => video.node === node);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <div
          className="rounded-card bg-surface-2 size-16 shrink-0 overflow-hidden border-2"
          style={{ borderColor: `var(--class-${defender.championClass})` }}
        >
          <ChampionPortrait
            src={defender.portraitUrl}
            fallbackSrc={defender.imageUrl}
            className="size-full object-cover"
          />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="heading text-[20px] leading-6 font-bold">{defender.name}</h2>
          <p className="text-fg-muted text-[13px]">
            {nodes.length} {nodes.length === 1 ? "node" : "nodes"} · {videos.length}{" "}
            {videos.length === 1 ? "video" : "videos"}
          </p>
        </div>
        {addButton}
      </div>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
        <Chip aria-pressed={node === null} onClick={() => setNode(null)}>
          All nodes
        </Chip>
        {nodes.map((value) => (
          <Chip key={value} aria-pressed={node === value} onClick={() => setNode(value)}>
            Node {value}
            <ChipCount>{videos.filter((video) => video.node === value).length}</ChipCount>
          </Chip>
        ))}
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((video) => {
          const ref = { id: video.youtubeId, startSeconds: video.startSeconds };
          return (
            <FightVideoCard
              key={video.id}
              counter={champion(video.counter)}
              defender={champion(video.defender)}
              embedSrc={embedUrl(ref)}
              watchHref={watchUrl(ref)}
              note={video.description}
              meta={
                <>
                  <Badge tone="accent">
                    Node {video.node} · S{video.seasonNumber}
                  </Badge>
                  {video.tier && <Badge>T{video.tier}</Badge>}
                  <span className="text-fg-muted text-[12px]">
                    {[video.addedByName, ago(video.createdAt)].filter(Boolean).join(" · ")}
                  </span>
                </>
              }
              actions={
                video.canRemove ? (
                  <ActionButton action="remove" label="Remove" onClick={() => setRemoving(video)} />
                ) : undefined
              }
            />
          );
        })}
      </div>

      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title="Remove this video?"
        description="Only the link is removed from the app: the video stays on YouTube."
        confirmLabel="Remove"
        closeOnConfirm={false}
        pending={pending}
        onConfirm={() => {
          if (!removing) return;
          const data = new FormData();
          data.set("videoId", String(removing.id));
          startTransition(() => remove(data));
        }}
      />
    </div>
  );
}
