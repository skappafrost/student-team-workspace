/**
 * `planDrop` is the decision the kanban board used to make in a drag handler
 * that had no test: it sent `{ status }` only (so `position` never moved and the
 * card jumped back on refetch) and returned early for a same-column reorder (so
 * the most common drag persisted nothing).
 *
 * The numbers here are the whole contract: a drop becomes an order, an order
 * becomes one `position` per row whose number changed. The wiring that calls
 * this from the board is not covered by a DOM-less runner — drag gestures in
 * `app/tests/` are, and this helper is what they would exercise.
 */
import { describe, expect, it } from 'bun:test';

import { isNoopDrop, planDrop } from '@/features/kanban/lib/drop-position';
import type { Task } from '@/features/kanban/api/types';

function task(id: string, position: number, status: Task['status'] = 'todo'): Task {
  return {
    id,
    project_id: 'p1',
    title: id,
    description: null,
    status,
    priority: 'medium',
    position,
    assignee_id: null,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z'
  };
}

describe('planDrop', () => {
  it('reorders inside one column even when every position is the default 0', () => {
    const column = [task('a', 0), task('b', 0), task('c', 0)];
    const plan = planDrop(column, column[2], 'a');

    expect(plan.order.map((t) => t.id)).toEqual(['c', 'a', 'b']);
    expect(plan.order.map((t) => t.position)).toEqual([0, 1, 2]);
    // The card that moved already sat at 0, so only its neighbours need a write.
    expect(plan.updates).toEqual([
      { id: 'a', position: 1 },
      { id: 'b', position: 2 }
    ]);
  });

  it('inserts ahead of the card it was dropped on', () => {
    const column = [task('a', 0), task('b', 1), task('c', 2)];
    const plan = planDrop(column, column[0], 'c');

    expect(plan.order.map((t) => t.id)).toEqual(['b', 'a', 'c']);
    expect(plan.index).toBe(1);
    expect(plan.updates).toEqual([
      { id: 'b', position: 0 },
      { id: 'a', position: 1 }
    ]);
  });

  it('appends when the drop target is the column itself', () => {
    const column = [task('x', 0), task('y', 0)];
    const plan = planDrop(column, task('moved', 0), 'todo');

    expect(plan.order.map((t) => t.id)).toEqual(['x', 'y', 'moved']);
    expect(plan.index).toBe(2);
    expect(plan.updates).toEqual([
      { id: 'y', position: 1 },
      { id: 'moved', position: 2 }
    ]);
  });

  it('renumbers a card that arrives from another column, which is not in this list', () => {
    const column = [task('x', 0), task('y', 1)];
    const plan = planDrop(column, task('moved', 7, 'doing'), 'y');

    expect(plan.order.map((t) => t.id)).toEqual(['x', 'moved', 'y']);
    expect(plan.order.map((t) => t.position)).toEqual([0, 1, 2]);
    expect(plan.updates).toEqual([
      { id: 'moved', position: 1 },
      { id: 'y', position: 2 }
    ]);
  });

  it('is a no-op when the card is dropped back where it started', () => {
    const column = [task('a', 0), task('b', 1)];
    const plan = planDrop(column, column[1], 'b');

    expect(isNoopDrop(plan, 'b', column)).toBe(true);
  });
});
