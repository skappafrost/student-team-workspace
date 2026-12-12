import { expect, test } from '@playwright/test';

import { APP } from './helpers';

/**
 * P-6, asserted on the wire instead of described in a comment.
 *
 * The old header was `connect-src 'self' ws: wss: http://127.0.0.1:8000
 * http://localhost:8000`: a bare `ws:` allows a socket to *any* host (an
 * exfiltration channel), while the two HTTP origins are never used — REST goes
 * through the BFF and `getCurrentUser()` runs on the server — and on a LAN
 * deployment they name the wrong machine anyway.
 *
 * The header is now derived from `NEXT_PUBLIC_API_URL`, so this spec asserts the
 * shape rather than a hand-copied string.
 */
test('connect-src names the socket origin and nothing wider', async ({ request }) => {
  const res = await request.get(`${APP}/auth/sign-in`);
  expect(res.ok()).toBeTruthy();

  const csp = res.headers()['content-security-policy'];
  expect(csp, 'CSP header missing').toBeTruthy();

  const directive = csp
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('connect-src'));
  expect(directive, 'no connect-src directive').toBeTruthy();

  const tokens = directive!.split(/\s+/).slice(1);
  expect(tokens).toContain("'self'");
  // The e2e backend is http://localhost:8000, so its socket spelling is this.
  expect(tokens).toContain('ws://localhost:8000');

  // Scheme-wide socket allowances are the thing being removed.
  expect(tokens).not.toContain('ws:');
  expect(tokens).not.toContain('wss:');
  // No HTTP origin: nothing in the browser fetches the backend over HTTP.
  expect(tokens.filter((token) => /^https?:/.test(token))).toEqual([]);
});
