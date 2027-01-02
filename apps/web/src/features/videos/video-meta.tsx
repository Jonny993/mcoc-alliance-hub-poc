import { Badge } from "@mcoc/ui/badge";

import type { VideoView } from "./types";

function ago(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days < 1) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  return `${Math.floor(days / 30)} mo ago`;
}

/**
 * Node, season and tier on one line, when it was added on the line below. The author is not shown:
 * a fight can be anyone's, even found online.
 */
export function VideoMeta({ video }: { video: VideoView }) {
  return (
    <>
      <span className="flex flex-wrap items-center gap-1.5">
        <Badge tone="accent">
          Node {video.node}
          {video.seasonNumber !== null && ` · S${video.seasonNumber}`}
        </Badge>
        {video.tier && <Badge>T{video.tier}</Badge>}
      </span>
      <span className="text-fg-muted text-caption">Uploaded {ago(video.createdAt)}</span>
    </>
  );
}
