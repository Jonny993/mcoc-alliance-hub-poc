/**
 * What a history entry remembers about the way back. Only a link from one section to another
 * starts it (never a menu), so the arrow shows only to somebody who was taken somewhere.
 */
export interface BackState {
  /** Entries between this one and the page the link was followed from. */
  mcocBack?: number | undefined;
  /** Opened from a push notification: there is no page behind, the arrow leads to the notifications. */
  mcocPush?: boolean | undefined;
  /** Where the card open on this entry was scrolled when the person left it. */
  mcocScroll?: { key: string; top: number; data?: string | undefined } | undefined;
}

/**
 * The state of the entry being written. A replaced entry keeps what it had. A new one counts one
 * more step while the person stays on the page they were taken to (filters, closing a card), and
 * forgets the way back when they go elsewhere by other means.
 */
export function nextState(
  current: BackState,
  navigation: { replace: boolean; samePage: boolean; followed: boolean },
): BackState {
  if (navigation.replace) {
    return {
      mcocBack: current.mcocBack,
      mcocPush: current.mcocPush,
      mcocScroll: current.mcocScroll,
    };
  }
  if (navigation.followed) return { mcocBack: 1 };
  if (!navigation.samePage) return {};
  if (current.mcocBack) return { mcocBack: current.mcocBack + 1 };
  return { mcocPush: current.mcocPush };
}
