import type { ChampionClass } from "@mcoc/ui/champion-card";

export interface VideoChampion {
  id: number;
  name: string;
  championClass: ChampionClass;
  /** Our own copy of the portrait. */
  portraitUrl: string;
  imageUrl: string | null;
}

export interface VideoView {
  id: number;
  youtubeId: string;
  startSeconds: number;
  defender: VideoChampion;
  counter: VideoChampion;
  node: number;
  seasonNumber: number;
  tier: number | null;
  description: string;
  addedByName: string;
  /** ISO time. */
  createdAt: string;
  warId: number | null;
  /** The author and the officers can remove it. */
  canRemove: boolean;
}

/** What the add dialog starts with (from a war node, or the defender's page). */
export interface VideoPrefill {
  defenderId?: number;
  counterId?: number;
  node?: number;
  warId?: number;
}
