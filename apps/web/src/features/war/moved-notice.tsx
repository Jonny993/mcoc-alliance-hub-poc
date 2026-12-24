import { Notice } from "@mcoc/ui/notice";

import type { MovedPlayer } from "@/features/defense/queries";

/** Who changed battlegroup with the war in progress and still has to be placed on defense. */
export function MovedNotice({ moved }: { moved: readonly MovedPlayer[] }) {
  return moved.map((player) => (
    <Notice key={player.id} tone="danger">
      {player.inGameName} moved from BG{player.from} to BG{player.to}: assign their new defense
      before the next war starts.
    </Notice>
  ));
}
