/**
 * Which wiki page the viewer shows, in precedence order.
 *
 * Extracted because the same rule was written as a `useMemo` whose dependencies
 * were `[selectedId, pages.length]` while the body read `pages[0].id` (FE-22):
 * a list that changed without changing length — a rename, a reorder, a search
 * that returns different rows — kept the old selection. A pure function cannot
 * go stale, and the rule it encodes is testable without a DOM.
 */
export interface PageSelectionInput {
  /** A page the reader clicked in this session; beats everything. */
  clickedId: string | null;
  /** `?page=` from the URL, so a link to a page opens that page. */
  urlId: string | null;
  /** The list currently on screen (tree, search results, recents). */
  pages: readonly { id: string }[];
}

export function resolveSelectedPageId({
  clickedId,
  urlId,
  pages
}: PageSelectionInput): string | null {
  if (clickedId) return clickedId;
  if (urlId) return urlId;
  return pages[0]?.id ?? null;
}
