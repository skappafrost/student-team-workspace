/**
 * The rule that stops "reconnecting" from being a permanent lie.
 *
 * The hook used to reconnect on every close, so a socket that the server refuses
 * every time (guest, non-member, deleted channel, or a handshake rejected before
 * `accept()`) left the chat page saying "Connection lost — reconnecting…" for as
 * long as the tab was open. Three cases decide it: the application's own refusal
 * codes, a run of attempts that never opened, and everything else.
 */
import { describe, expect, it } from 'bun:test';

import { decideAfterClose, MAX_ATTEMPTS_WITHOUT_OPEN } from '@/lib/realtime/reconnect-policy';

describe('decideAfterClose', () => {
  it('refuses at once on the application refusal codes', () => {
    for (const code of [4401, 4403, 4404]) {
      expect(decideAfterClose(code, 1)).toBe('refuse');
    }
  });

  it('retries a drop that arrived after a healthy connection', () => {
    // 1006 is what a browser reports for both a dropped network and a refused
    // handshake, so the code alone is not enough — the attempt count is.
    expect(decideAfterClose(1006, 1)).toBe('retry');
    expect(decideAfterClose(1001, 1)).toBe('retry');
  });

  it('gives up once the attempts have never opened', () => {
    expect(decideAfterClose(1006, MAX_ATTEMPTS_WITHOUT_OPEN)).toBe('refuse');
    expect(decideAfterClose(1006, MAX_ATTEMPTS_WITHOUT_OPEN - 1)).toBe('retry');
  });

  it('does not treat a normal 1000 close as a refusal', () => {
    expect(decideAfterClose(1000, 1)).toBe('retry');
  });
});
