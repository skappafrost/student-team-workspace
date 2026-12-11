import { describe, expect, test } from 'bun:test';

import { localInputToNaiveUtc, parseNaiveUtc, toNaiveUtc } from '../src/lib/naive-utc';

/**
 * FE-17: the calendar read naive-UTC timestamps as local time, and wrote local
 * wall clock as if it were UTC. These assertions are written as *instants* so
 * they hold in any `TZ`, including CI's UTC and this machine's +07.
 */
describe('parseNaiveUtc', () => {
  test('a timestamp with no offset is UTC, not local', () => {
    expect(parseNaiveUtc('2026-08-28T09:00:00').getTime()).toBe(
      Date.UTC(2026, 7, 28, 9, 0, 0)
    );
  });

  test('an explicit Z is left alone', () => {
    expect(parseNaiveUtc('2026-08-28T09:00:00.000Z').getTime()).toBe(
      Date.UTC(2026, 7, 28, 9, 0, 0)
    );
  });

  test('an explicit offset is honoured, not doubled', () => {
    expect(parseNaiveUtc('2026-08-28T16:00:00+07:00').getTime()).toBe(
      Date.UTC(2026, 7, 28, 9, 0, 0)
    );
  });
});

describe('toNaiveUtc', () => {
  test('emits second precision with no Z and no offset', () => {
    expect(toNaiveUtc(new Date(Date.UTC(2026, 7, 28, 9, 0, 0, 123)))).toBe('2026-08-28T09:00:00');
  });

  test('is the inverse of parseNaiveUtc', () => {
    const value = '2026-12-31T23:59:59';
    expect(toNaiveUtc(parseNaiveUtc(value))).toBe(value);
  });
});

describe('localInputToNaiveUtc', () => {
  test('wall clock from datetime-local survives the round trip', () => {
    const wallClock = '2026-08-28T16:00';
    const stored = localInputToNaiveUtc(wallClock);

    expect(stored).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/);
    // Re-reading it as UTC must land back on the wall clock the user typed.
    expect(parseNaiveUtc(stored).getTime()).toBe(new Date(wallClock).getTime());
  });

  test('an empty value stays empty so optional end_at remains null', () => {
    expect(localInputToNaiveUtc('')).toBe('');
  });
});
