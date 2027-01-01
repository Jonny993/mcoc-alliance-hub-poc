import type { ChampionClass } from "@mcoc/ui/champion-card";

export interface VideoChampion {
  id: number;
  name: string;
  championClass: ChampionClass;
  /** Our own copy of the portrait. */
  portraitUrl: string;
  imageUrl: string | null;
}

/** The version of a champion in a fight, when the video says it. */
export interface VideoVersion {
  stars: number | null;
  rank: number | null;
  /** 0 is "no ascension". */
  ascension: number | null;
}

export interface VideoView {
  id: number;
  youtubeId: string;
  startSeconds: number;
  defender: VideoChampion;
  counter: VideoChampion;
  defenderVersion: VideoVersion;
  counterVersion: VideoVersion;
  node: number;
  /** Not said for most videos. */
  seasonNumber: number | null;
  tier: number | null;
  description: string;
  addedByName: string;
  /** ISO time. */
  createdAt: string;
  warId: number | null;
  /** The author and the officers can edit or remove it. */
  canRemove: boolean;
}

/** What the add dialog starts with (from a war node, or the defender's page). */
export interface VideoPrefill {
  defenderId?: number;
  counterId?: number;
  node?: number;
  warId?: number;
  /** What the place the dialog was opened from fixes: it cannot be changed there. */
  lock?: readonly ("defender" | "node")[];
}
