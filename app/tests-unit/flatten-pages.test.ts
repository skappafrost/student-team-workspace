/**
 * The page list is a tree on the wire and a flat `parent_id` list in the app.
 *
 * Reading the tree as a flat array is what hid every nested page: the sidebar
 * rendered the roots it received, and a child lived inside its parent's
 * `children` and was never drawn or clickable. These cases pin the shape the
 * rest of the feature assumes.
 */
import { describe, expect, it } from 'bun:test';

import { flattenPageTree } from '@/features/wiki/lib/flatten-pages';
import type { WikiPageSummary } from '@/features/wiki/api/types';

const page = (id: string, parent_id: string | null = null, children?: WikiPageSummary[]) => ({
  id,
  parent_id,
  title: id,
  slug: id,
  ...(children ? { children } : {})
});

describe('flattenPageTree', () => {
  it('returns roots and children in tree order', () => {
    const tree = [page('a', null, [page('a1', 'a'), page('a2', 'a')]), page('b')];

    expect(flattenPageTree(tree).map((p) => p.id)).toEqual(['a', 'a1', 'a2', 'b']);
  });

  it('keeps the parent_id a consumer needs to rebuild the nest', () => {
    const flat = flattenPageTree([page('a', null, [page('a1', 'a', [page('a1x', 'a1')])])]);

    expect(flat.find((p) => p.id === 'a1x')?.parent_id).toBe('a1');
  });

  it('drops the children field from the rows it emits', () => {
    const flat = flattenPageTree([page('a', null, [page('a1', 'a')])]);

    expect(flat.every((p) => !('children' in p && p.children !== undefined))).toBe(true);
  });

  it('handles an empty and a missing list', () => {
    expect(flattenPageTree([])).toEqual([]);
    expect(flattenPageTree(undefined)).toEqual([]);
    expect(flattenPageTree(null)).toEqual([]);
  });
});
