/**
 * What to do when a realtime socket closes.
 *
 * Split out of `use-websocket.ts` so the rule is testable without a DOM: the
 * hook's former behaviour was "always reconnect, forever", which the UI rendered
 * as a permanent "reconnecting" line for a socket the server was refusing every
 * time — a guest, a non-member, a deleted channel, or a handshake the server
 * rejects before `accept()` (which reaches the browser as 1006, with no reason).
 */

/** Close codes the application sends when it refuses after `accept()`. */
const REFUSED_CLOSE_CODES = new Set([4401, 4403, 4404]);

/**
 * How many consecutive attempts may fail without the socket ever opening before
 * we stop. A first handshake that 404s the channel will never succeed, and the
 * backoff cannot tell it from a flaky network.
 */
export const MAX_ATTEMPTS_WITHOUT_OPEN = 3;

export type CloseDecision = 'retry' | 'refuse';

export function decideAfterClose(closeCode: number, attemptsWithoutOpen: number): CloseDecision {
  if (REFUSED_CLOSE_CODES.has(closeCode)) return 'refuse';
  if (attemptsWithoutOpen >= MAX_ATTEMPTS_WITHOUT_OPEN) return 'refuse';
  return 'retry';
}
