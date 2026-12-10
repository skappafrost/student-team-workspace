/**
 * The sign-in form now honours `?from=`, because an invitation link has to
 * survive a trip through it. That makes the parameter an open-redirect candidate:
 * `//evil.example` and `https://evil.example` are both absolute in a browser.
 */
import { describe, expect, it } from 'bun:test';

import { resolveRedirect } from '@/lib/auth-redirect';

describe('resolveRedirect', () => {
  it('returns the same-site path it was given', () => {
    expect(resolveRedirect('?from=%2Finvites%2Faccept%3Ftoken%3Dabc')).toBe(
      '/invites/accept?token=abc'
    );
  });

  it('falls back when there is no from', () => {
    expect(resolveRedirect('')).toBe('/dashboard');
    expect(resolveRedirect('?other=1')).toBe('/dashboard');
  });

  it('refuses a protocol-relative or absolute target', () => {
    expect(resolveRedirect('?from=//evil.example/x')).toBe('/dashboard');
    expect(resolveRedirect('?from=https%3A%2F%2Fevil.example')).toBe('/dashboard');
    expect(resolveRedirect('?from=%2F%5Cevil.example')).toBe('/dashboard');
  });

  it('accepts a caller-supplied fallback', () => {
    expect(resolveRedirect('', '/dashboard/wiki')).toBe('/dashboard/wiki');
  });
});
