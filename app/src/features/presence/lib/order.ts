/**
 * Roster ordering for presence-aware lists (S6 debt, sourced from Zulip's
 * `buddy_list_presence` — see `design-references/catalogs/usages.json`).
 *
 * Online first, then away, then do-not-disturb, then offline, ties broken by the
 * label so the list does not reshuffle on every presence frame. Ties are the
 * common case: most people in a small workspace share the same status.
 */
import type { PresenceStatus } from '../api/types';

const RANK: Record<PresenceStatus, number> = {
  online: 0,
  away: 1,
  dnd: 2,
  offline: 3
};

export function orderByPresence<T>(
  items: readonly T[],
  statusOf: (item: T) => PresenceStatus | undefined,
  labelOf: (item: T) => string
): T[] {
  return items.toSorted((a, b) => {
    const rankA = RANK[statusOf(a) ?? 'offline'];
    const rankB = RANK[statusOf(b) ?? 'offline'];
    if (rankA !== rankB) return rankA - rankB;
    return labelOf(a).localeCompare(labelOf(b));
  });
}
