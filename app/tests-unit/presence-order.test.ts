import { describe, expect, test } from 'bun:test';

import { orderByPresence } from '../src/features/presence/lib/order';

type Row = { id: string; name: string };

const rows: Row[] = [
  { id: 'zed', name: 'Zed' },
  { id: 'amy', name: 'Amy' },
  { id: 'bob', name: 'Bob' }
];

const statusOf =
  (statuses: Record<string, 'online' | 'away' | 'dnd' | 'offline' | undefined>) => (row: Row) =>
    statuses[row.id];

describe('orderByPresence', () => {
  test('online comes first, offline last', () => {
    const ordered = orderByPresence(
      rows,
      statusOf({ amy: 'offline', bob: 'online', zed: 'away' }),
      (r) => r.name
    );
    expect(ordered.map((r) => r.id)).toEqual(['bob', 'zed', 'amy']);
  });

  test('equal status falls back to the label, so frames do not reshuffle the list', () => {
    const ordered = orderByPresence(rows, statusOf({}), (r) => r.name);
    expect(ordered.map((r) => r.name)).toEqual(['Amy', 'Bob', 'Zed']);
  });

  test('an unknown person is treated as offline, not hidden', () => {
    const ordered = orderByPresence(
      rows,
      statusOf({ bob: 'online' }) /* amy + zed unknown */,
      (r) => r.name
    );
    expect(ordered.map((r) => r.id)).toEqual(['bob', 'amy', 'zed']);
  });

  test('does not mutate its input', () => {
    const input = [...rows];
    orderByPresence(input, statusOf({ bob: 'online' }), (r) => r.name);
    expect(input.map((r) => r.id)).toEqual(['zed', 'amy', 'bob']);
  });
});
