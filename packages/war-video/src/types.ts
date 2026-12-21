import type { Candidate, Rect } from "@mcoc/roster-import";

/** A node number oval found in one frame. Pixels of the frame the oval was found in. */
export interface Oval {
  /** Centre of the oval. */
  x: number;
  y: number;
  /** Width of the oval; the zoom of the recording is in this number. */
  width: number;
  /** How well the oval matched, 0 to 1. */
  score: number;
}

/** One look at one node in one frame. */
export interface Sighting {
  frame: number;
  oval: Oval;
  /** The node number read in the oval, 1 to 50, or null when it could not be read. */
  node: number | null;
  /** Where the defender's portrait is, above the oval. */
  portrait: Rect;
  /** Best guesses for the champion in this one frame, best first. */
  candidates: Candidate[];
}

export type NodeState = "sure" | "doubt" | "missing";

/** What the video says about one node, after voting over all frames. */
export interface NodeReading {
  node: number;
  state: NodeState;
  /** Best guesses, best first (empty for a node that was never read). */
  candidates: Candidate[];
  /** How many frames showed this node. */
  sightings: number;
  /** A small picture of the portrait as it looked in the video, to check a guess by eye. */
  preview: Rect | null;
  /** Frame the preview was cut from. */
  previewFrame: number | null;
}
