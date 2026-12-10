import type { ActivityItem } from './types';

export async function getActivity(): Promise<ActivityItem[]> {
  const res = await fetch('/api/activity', { cache: 'no-store' });
  if (!res.ok) {
    // `[]` turned a failed read into "no activity yet", which the overview then
    // drew as the empty state. Throw so the card can say which one it is.
    const data = (await res.json().catch(() => ({}))) as { error?: string; detail?: string };
    throw new Error(data.error || data.detail || `Could not load activity (${res.status})`);
  }
  const data = (await res.json()) as { activities?: ActivityItem[] };
  return data.activities ?? [];
}
