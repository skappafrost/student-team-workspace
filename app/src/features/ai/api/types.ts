export interface SummarizeResponse {
  summary: string;
}

export type SummaryKind = 'task' | 'page' | 'channel';

export interface SummarizePayload {
  kind: SummaryKind;
  ref_id: string;
}

export interface AISearchResult {
  kind: string;
  id: string;
  title: string;
  snippet: string;
  workspace_id: string;
  /** Tasks only: the board the result belongs to, so a click can deep-link. */
  project_id?: string | null;
  score: number;
}

export interface AISearchResponse {
  results: AISearchResult[];
}
