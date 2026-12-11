/**
 * The API speaks ISO-8601 **naive UTC**: no `Z`, no offset (docs/API.md,
 * `dependencies._utcnow()` stores it, `test_dialect_parity.py` pins it).
 *
 * JavaScript does not: `new Date('2026-08-28T09:00:00')` parses as *local* time.
 * Reading an API timestamp without crossing that boundary shifts it by the
 * client's UTC offset — 7 hours in Vietnam, in both directions (display shows a
 * past time, writes store a future one). Every timestamp therefore goes through
 * one of these three functions; do not call `new Date()` / `parseISO()` on a
 * value that came from the API.
 */

/** A trailing `Z` or `±hh:mm` means the sender already pinned the instant. */
const HAS_OFFSET = /(?:Z|[+-]\d{2}:?\d{2})$/i;

/** Read an API timestamp as the UTC instant it denotes. */
export function parseNaiveUtc(value: string): Date {
  const trimmed = value.trim();
  return new Date(HAS_OFFSET.test(trimmed) ? trimmed : `${trimmed}Z`);
}

/** Format an instant the way the API wants it: naive UTC, second precision. */
export function toNaiveUtc(value: Date): string {
  return value.toISOString().replace(/\.\d{3}Z$/, '');
}

/**
 * A `datetime-local` input reports *wall clock in the user's zone* — e.g.
 * `2026-08-28T16:00` in Vietnam means 09:00 UTC. Convert before sending.
 */
export function localInputToNaiveUtc(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return trimmed;
  return toNaiveUtc(new Date(trimmed));
}
