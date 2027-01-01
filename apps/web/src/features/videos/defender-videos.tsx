"use client";

import { ActionButton } from "@mcoc/ui/action-button";
import { Badge } from "@mcoc/ui/badge";
import { ChampionPortrait } from "@mcoc/ui/champion-portrait";
import { Chip, ChipCount } from "@mcoc/ui/chip";
import { ConfirmDialog } from "@mcoc/ui/confirm-dialog";
import { FightVideoCard } from "@mcoc/ui/fight-video-card";
import { useActionState, useState, startTransition } from "react";

import { removeFightVideo, type VideoActionState } from "./actions";
import { EditVideo, type ChampionPick } from "./add-video-dialog";
import type { VideoChampion, VideoVersion, VideoView } from "./types";
import { embedUrl, watchUrl } from "./youtube";

const initial: VideoActionState = { ok: false, message: "" };

const champion = (value: VideoChampion) => ({
  name: value.name,
  championClass: value.championClass,
  imageUrl: value.portraitUrl,
  fallbackImageUrl: value.imageUrl,
});

/** "7★ R4 A2", or nothing when the video does not say. */
function versionLabel(version: VideoVersion): string {
  return [
    version.stars ? `${version.stars}★` : "",
    version.rank ? `R${version.rank}` : "",
    version.ascension ? `A${version.ascension}` : "",
  ]
    .filter(Boolean)
    .join(" ");
}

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
  champions,
}: {
  defender: VideoChampion;
  videos: VideoView[];
  /** The add dialog, with this defender filled in. */
  addButton: React.ReactNode;
  champions: readonly ChampionPick[];
}) {
  const [editing, setEditing] = useState<VideoView | null>(null);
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

      <div className="flex flex-wrap gap-2">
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
                  {(versionLabel(video.counterVersion) || versionLabel(video.defenderVersion)) && (
                    <span className="text-fg-muted text-[12px]">
                      {versionLabel(video.counterVersion) || video.counter.name} vs{" "}
                      {versionLabel(video.defenderVersion) || video.defender.name}
                    </span>
                  )}
                  <span className="text-fg-muted text-[12px]">
                    {[video.addedByName, ago(video.createdAt)].filter(Boolean).join(" · ")}
                  </span>
                </>
              }
              actions={
                video.canRemove ? (
                  <>
                    <ActionButton action="edit" label="Edit" onClick={() => setEditing(video)} />
                    <ActionButton
                      action="remove"
                      label="Remove"
                      onClick={() => setRemoving(video)}
                    />
                  </>
                ) : undefined
              }
            />
          );
        })}
      </div>

      <EditVideo video={editing} champions={champions} onClose={() => setEditing(null)} />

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
