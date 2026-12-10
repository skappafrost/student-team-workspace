/**
 * Where to send someone after they sign in.
 *
 * The invite link carries its token in `?from=`, so the page it points at has to
 * survive a trip through the sign-in form. Only a same-site path is accepted: an
 * `//evil.example` or `https://evil.example` value would otherwise turn this
 * form into an open redirect.
 */
export function resolveRedirect(search: string, fallback = '/dashboard'): string {
  const target = new URLSearchParams(search).get('from');
  if (!target) return fallback;
  // A leading single slash, not a protocol-relative `//` and not a scheme.
  if (!target.startsWith('/') || target.startsWith('//')) return fallback;
  if (target.startsWith('/\\')) return fallback;
  return target;
}
