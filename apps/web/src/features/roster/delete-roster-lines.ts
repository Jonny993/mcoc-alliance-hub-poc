import type { RosterDeletionPreview } from "./delete-roster";

/** What goes with the roster, as short lines for the confirmation. */
export function deletionLines(preview: RosterDeletionPreview): string[] {
  const lines = [
    `${preview.champions} champion${preview.champions === 1 ? "" : "s"} in the roster`,
  ];
  if (preview.defenders > 0) {
    lines.push(
      `${preview.defenders} defender${preview.defenders === 1 ? "" : "s"} placed on the open season defense: their nodes become empty`,
    );
  }
  if (preview.plannedFights > 0) {
    lines.push(
      `${preview.plannedFights} planned fight${preview.plannedFights === 1 ? "" : "s"} in the open war: the attacker and counter are cleared from those nodes`,
    );
  }
  return lines;
}
