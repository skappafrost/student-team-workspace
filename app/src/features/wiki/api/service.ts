import { WikiPage, WikiPageSummary, WikiPageVersion } from './types';
import { createApiClient } from '@/lib/api-client';
import { flattenPageTree } from '../lib/flatten-pages';

const apiRequest = createApiClient('/api/pages');


export async function getPages(): Promise<WikiPageSummary[]> {
  const data = await apiRequest<{ pages: WikiPageSummary[] }>('');
  // The endpoint answers a tree; every consumer here keys off `parent_id`, so a
  // nested child used to vanish from the sidebar entirely.
  return flattenPageTree(data.pages);
}

export interface CreatePagePayload {
  title: string;
  slug: string;
  content?: string;
  parent_id?: string | null;
}

export async function createPage(payload: CreatePagePayload): Promise<WikiPage> {
  // `POST` answers the created page itself (`PageOut`), not a `{ page }`
  // wrapper like the detail route: the BFF passes the backend body through
  // untouched (`app/api/pages/route.ts`). Unwrapping here read `undefined.id`.
  return apiRequest<WikiPage>('', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export async function searchPages(q: string, recent = false): Promise<WikiPageSummary[]> {
  const params = new URLSearchParams();
  if (recent) {
    params.set('recent', 'true');
  } else if (q.trim()) {
    params.set('search', q.trim());
  }
  const data = await apiRequest<{ pages: WikiPageSummary[] }>(`?${params.toString()}`);
  return data.pages || [];
}

export async function getPage(id: string): Promise<WikiPage | null> {
  const data = await apiRequest<{ page: WikiPage | null }>(`/${encodeURIComponent(id)}`);
  return data.page ?? null;
}

export async function getPageHistory(id: string): Promise<WikiPageVersion[]> {
  const data = await apiRequest<{ versions: WikiPageVersion[] }>(
    `/${encodeURIComponent(id)}/history`
  );
  return data.versions || [];
}

export async function restorePageVersion(
  id: string,
  version: number
): Promise<WikiPage | null> {
  const data = await apiRequest<{ page: WikiPage | null }>(
    `/${encodeURIComponent(id)}/history`,
    { method: 'POST', body: JSON.stringify({ version }) }
  );
  return data.page ?? null;
}

export async function getPageBacklinks(id: string): Promise<WikiPageSummary[]> {
  const data = await apiRequest<{ backlinks: WikiPageSummary[] }>(
    `/${encodeURIComponent(id)}/backlinks`
  );
  return data.backlinks || [];
}
