import type { Task } from '../api/types';

export type PersistedPosition = { id: string; position: number };

export type DropPlan = {
  /** The destination column in its new order, positions already renumbered. */
  order: Task[];
  /** Where the dragged card sits inside `order`. */
  index: number;
  /** Rows whose stored position must change, one PATCH each. */
  updates: PersistedPosition[];
};

/**
 * Resolve a drop into the exact rows the API has to persist.
 *
 * Two defects lived here before this helper existed. The board sent only
 * `{ status }`, so `Task.position` — the column the read path sorts by — never
 * moved and a card jumped back on the next refetch. And a reorder inside one
 * column was dropped on the floor entirely (`destinationColumn === sourceColumn`
 * returned early), which is the case a board is used for most.
 *
 * Positions are renumbered to the plain index instead of using midpoints
 * between neighbours: `Task.position` defaults to `0.0` (`backend/models.py`),
 * so a freshly seeded column is all zeroes and every midpoint is `0` — the very
 * value that leaves the order unchanged. Renumbering is deterministic and the
 * column is small (a board column, not a backlog).
 *
 * `overId` is either the column id (append) or a card id in the destination
 * column (insert ahead of it). An id that is not in the column also appends,
 * which is what a drop on empty space means.
 */
export function planDrop(columnTasks: Task[], activeTask: Task, overId: string): DropPlan {
  const without = columnTasks.filter((task) => task.id !== activeTask.id);
  const currentIndex = columnTasks.findIndex((task) => task.id === activeTask.id);

  let index: number;
  if (overId === activeTask.id) {
    index = currentIndex === -1 ? without.length : currentIndex;
  } else {
    const overIndex = without.findIndex((task) => task.id === overId);
    index = overIndex === -1 ? without.length : overIndex;
  }

  const order = [...without.slice(0, index), activeTask, ...without.slice(index)].map(
    (task, position) => ({ ...task, position })
  );

  const updates: PersistedPosition[] = [];
  order.forEach((task, position) => {
    if (columnTasks.find((t) => t.id === task.id)?.position !== position) {
      updates.push({ id: task.id, position });
    }
  });

  return { order, index, updates };
}

/** True when the drop changes nothing, so the caller can skip the request. */
export function isNoopDrop(plan: DropPlan, activeId: string, columnTasks: Task[]): boolean {
  if (plan.updates.length > 0) return false;
  const currentIndex = columnTasks.findIndex((task) => task.id === activeId);
  return currentIndex === plan.index;
}
