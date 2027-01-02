"use client";

import { ActionButton } from "@mcoc/ui/action-button";
import { ChampionPortrait } from "@mcoc/ui/champion-portrait";
import { ConfirmDialog } from "@mcoc/ui/confirm-dialog";
import { FightVideoCard } from "@mcoc/ui/fight-video-card";
import { NativeSelect } from "@mcoc/ui/input";
import { useActionState, useState, startTransition } from "react";

import { removeFightVideo, type VideoActionState } from "./actions";
import { EditVideo, type ChampionPick } from "./add-video-dialog";
import type { VideoChampion, VideoView } from "./types";
import { VideoMeta } from "./video-meta";
import { embedUrl, watchUrl } from "./youtube";

const initial: VideoActionState = { ok: false, message: "" };

const champion = (value: VideoChampion) => ({
  name: value.name,
  championClass: value.championClass,
  imageUrl: value.portraitUrl,
  fallbackImageUrl: value.imageUrl,
});

/** The videos filmed against one defender, with a chip for each node it stood on. */
export function DefenderVideos({
  defender,
  videos,
  addButton,
  champions,
  initialNode = null,
}: {
  defender: VideoChampion;
  videos: VideoView[];
  /** The add dialog, with this defender filled in. */
  addButton: React.ReactNode;
  champions: readonly ChampionPick[];
  /** The node to start on, from a search for one node. */
  initialNode?: number | null;
}) {
  const [editing, setEditing] = useState<VideoView | null>(null);
  const [node, setNode] = useState<number | null>(
    initialNode !== null && videos.some((video) => video.node === initialNode) ? initialNode : null,
  );
  const [removing, setRemoving] = useState<VideoView | null>(null);
  const [, remove, pending] = useActionState(async (previous: VideoActionState, data: FormData) => {
    const result = await removeFightVideo(previous, data);
    setRemoving(null);
    return result;
  }, initial);

  const nodes = [...new Set(videos.map((video) => video.node))].sort((a, b) => a - b);
  const shown = (node === null ? videos : videos.filter((video) => video.node === node)).toSorted(
    (a, b) => a.node - b.node,
  );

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
          <h2 className="heading text-section-title leading-6 font-bold">{defender.name}</h2>
          <p className="text-fg-muted text-small">
            {nodes.length} {nodes.length === 1 ? "node" : "nodes"} · {videos.length}{" "}
            {videos.length === 1 ? "video" : "videos"}
          </p>
        </div>
        {addButton}
      </div>

      <NativeSelect
        aria-label="Node"
        value={node === null ? "" : String(node)}
        onChange={(event) => setNode(event.target.value === "" ? null : Number(event.target.value))}
      >
        <option value="">
          All nodes ({videos.length} {videos.length === 1 ? "video" : "videos"})
        </option>
        {nodes.map((value) => (
          <option key={value} value={value}>
            Node {value} ({videos.filter((video) => video.node === value).length})
          </option>
        ))}
      </NativeSelect>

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
              meta={<VideoMeta video={video} />}
              actions={
                video.canRemove ? (
                  <>
                    <ActionButton
                      action="edit"
                      label="Edit"
                      iconOnly
                      onClick={() => setEditing(video)}
                    />
                    <ActionButton
                      action="remove"
                      label="Remove"
                      iconOnly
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
