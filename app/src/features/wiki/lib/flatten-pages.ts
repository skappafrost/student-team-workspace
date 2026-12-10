import type { WikiPageSummary } from '../api/types';

/**
 * The page list endpoint answers a tree (`PageTreeItem` with `children`), while
 * every consumer in the app — the sidebar, the picker, the parent selector —
 * works from a flat list keyed by `parent_id`.
 *
 * Reading the response as `WikiPageSummary[]` therefore dropped every nested page
 * silently: the array held roots only, so a child page never appeared in the
 * sidebar and could not be opened at all. This rebuilds the flat list the rest of
 * the feature expects, and keeps a child whose parent is missing (an orphan from
 * a race) rather than losing it.
 */
export function flattenPageTree(pages: WikiPageSummary[] | undefined | null): WikiPageSummary[] {
  if (!pages) return [];
  const flat: WikiPageSummary[] = [];

  const walk = (nodes: WikiPageSummary[]): void => {
    for (const node of nodes) {
      const { children, ...rest } = node;
      flat.push(rest);
      if (children && children.length > 0) walk(children);
    }
  };

  walk(pages);
  return flat;
}
