import { describe, expect, test } from 'bun:test';

import { resolveSelectedPageId } from '../src/features/wiki/lib/selection';

const pages = [{ id: 'first' }, { id: 'second' }];

describe('resolveSelectedPageId', () => {
  test('a page clicked in this session wins over the URL', () => {
    expect(resolveSelectedPageId({ clickedId: 'second', urlId: 'first', pages })).toBe('second');
  });

  test('?page= opens that page when nothing was clicked', () => {
    expect(resolveSelectedPageId({ clickedId: null, urlId: 'second', pages })).toBe('second');
  });

  test('falls back to the first page on screen', () => {
    expect(resolveSelectedPageId({ clickedId: null, urlId: null, pages })).toBe('first');
  });

  test('same length, different first page: the answer follows the list (FE-22)', () => {
    // The old memo depended on `pages.length`, so this render kept 'first'.
    const reordered = [{ id: 'second' }, { id: 'first' }];
    expect(resolveSelectedPageId({ clickedId: null, urlId: null, pages: reordered })).toBe(
      'second'
    );
  });

  test('an empty list selects nothing', () => {
    expect(resolveSelectedPageId({ clickedId: null, urlId: null, pages: [] })).toBeNull();
  });
});
