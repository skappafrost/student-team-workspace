'use client';

/**
 * Wiki page shell
 *
 * Sources (zero-native-design rule):
 * - Page layout wrapper: project PageContainer
 * - Two-pane responsive grid: Tailwind CSS grid utilities
 * - Failed-load state: this repo's own error `<Empty>` treatment, as used by
 *   `features/notifications/components/notification-list.tsx`,
 *   `features/files/components/file-list.tsx`,
 *   `features/deadlines/components/deadlines-page.tsx`
 * - Query orchestration: TanStack Query (React Query)
 *   (https://tanstack.com/query/latest)
 */

import { useState } from 'react';
import { useQueryState } from 'nuqs';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import PageContainer from '@/components/layout/page-container';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { useDebounce } from '@/hooks/use-debounce';
import {
  pagesQueryOptions,
  pageQueryOptions,
  recentPagesQueryOptions,
  searchPagesQueryOptions,
  wikiKeys
} from '../api/queries';
import { createPage } from '../api/service';
import { WikiSidebar } from './wiki-sidebar';
import { PageViewer } from './page-viewer';
import { resolveSelectedPageId } from '../lib/selection';

/**
 * A slug the backend accepts (`^[a-zA-Z0-9_-]+$`) and that does not collide with
 * an existing page — the API rejects duplicates, and a user clicking "New page"
 * twice should get two pages, not an error on the second.
 */
function nextPageSlug(title: string, taken: Set<string>): string {
  const base =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'page';
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

export default function WikiPage() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // `?page=<id>` makes a wiki page linkable: kbar and AI search hand out a URL
  // instead of the landing page, and the URL survives a reload (FE-18).
  const [pageParam] = useQueryState('page', { defaultValue: '' });
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 250);

  const isSearching = debouncedSearch.trim().length > 0;

  const pagesQuery = useQuery(pagesQueryOptions());
  const searchPagesQuery = useQuery(searchPagesQueryOptions(debouncedSearch));
  const recentPagesQuery = useQuery(recentPagesQueryOptions());

  const basePages = pagesQuery.data ?? [];
  const searchResults = searchPagesQuery.data ?? [];
  const displayedPages = isSearching ? searchResults : basePages;
  // Whichever query is on screen is the one that can fail, and a failed one has
  // to say so: falling through to the sidebar would report the refusal as
  // "No pages found.", which is a different claim than the backend made.
  const listQuery = isSearching ? searchPagesQuery : pagesQuery;
  const isLoading = listQuery.isLoading;

  const selectedPageId = resolveSelectedPageId({
    clickedId: selectedId,
    urlId: pageParam || null,
    pages: displayedPages
  });

  const pageQuery = useQuery(pageQueryOptions(selectedPageId));

  const queryClient = useQueryClient();
  const createPageMutation = useMutation({
    mutationFn: createPage,
    onSuccess: (created) => {
      // Select it straight away: a page created into a list that has not
      // refetched yet would otherwise land with nothing visibly happening.
      setSelectedId(created.id);
      void queryClient.invalidateQueries({ queryKey: wikiKeys.all });
      toast.success(`Created “${created.title}”`);
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to create page');
    }
  });

  const handleCreatePage = () => {
    const taken = new Set(basePages.map((p) => p.slug));
    const title = 'Untitled page';
    createPageMutation.mutate({
      title,
      slug: nextPageSlug(title, taken),
      content: ''
    });
  };

  return (
    <PageContainer pageTitle='Wiki' pageDescription='Browse workspace pages and documentation.'>
      <div
        className={cn(
          'glass orbit-panel orbit-card relative grid h-[calc(100dvh-10rem)] w-full gap-3 overflow-hidden p-3 sm:p-4 lg:grid-cols-[320px_1fr]'
        )}
      >
        {isLoading ? (
          <div className='flex flex-col gap-4 p-2'>
            <Skeleton className='bg-primary/10 h-8 w-1/2 rounded-lg' />
            <Skeleton className='bg-foreground/5 h-6 w-full rounded-lg' />
            <Skeleton className='bg-foreground/5 h-6 w-full rounded-lg' />
            <Skeleton className='bg-foreground/5 h-6 w-full rounded-lg' />
          </div>
        ) : listQuery.isError ? (
          <Empty className='glass orbit-card border-0 py-16'>
            <EmptyHeader>
              <EmptyMedia variant='icon' className='glass orbit-pill size-12'>
                <Icons.warning className='text-destructive size-6' />
              </EmptyMedia>
              <EmptyTitle>Failed to load pages</EmptyTitle>
              <EmptyDescription>
                {listQuery.error instanceof Error
                  ? listQuery.error.message
                  : 'Something went wrong.'}
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button variant='outline' size='sm' onClick={() => listQuery.refetch()}>
                Try again
              </Button>
            </EmptyContent>
          </Empty>
        ) : (
          <WikiSidebar
            pages={displayedPages}
            recentPages={recentPagesQuery.data ?? []}
            selectedId={selectedPageId}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onSelect={setSelectedId}
            onCreatePage={handleCreatePage}
            isCreating={createPageMutation.isPending}
          />
        )}

        <div className='min-h-0 flex-1 overflow-hidden rounded-2xl border border-transparent bg-transparent sm:gap-4'>
          <PageViewer
            page={pageQuery.data}
            isLoading={pageQuery.isLoading}
            onSelectPage={setSelectedId}
          />
        </div>
      </div>
    </PageContainer>
  );
}
