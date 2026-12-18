'use client';

/**
 * Page viewer / content pane
 *
 * Sources (zero-native-design rule):
 * - Card shell + header: shadcn/ui Card
 *   (https://ui.shadcn.com/docs/components/card) — based on Base UI primitives
 * - Scrollable body: shadcn/ui ScrollArea
 *   (https://ui.shadcn.com/docs/components/scroll-area)
 * - Skeleton loading state: shadcn/ui Skeleton
 *   (https://ui.shadcn.com/docs/components/skeleton)
 * - Markdown editor placeholder: @uiw/react-md-editor (documented; to be wired in W6-3)
 *   (https://github.com/uiwjs/react-md-editor)
 */

import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { Icons } from '@/components/icons';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import type { WikiPage } from '../api/types';
import { pageBacklinksQueryOptions } from '../api/queries';
import { AISummaryCard } from '@/features/ai/components/ai-summary-card';
import { PageHistorySheet } from './page-history-sheet';

interface PageViewerProps {
  page: WikiPage | null | undefined;
  isLoading?: boolean;
  onSelectPage?: (id: string) => void;
}

export function PageViewer({ page, isLoading, onSelectPage }: PageViewerProps) {
  const backlinksQuery = useQuery(pageBacklinksQueryOptions(page?.id ?? null));
  const backlinks = backlinksQuery.data ?? [];
  if (isLoading) {
    return (
      <Card className='glass orbit-panel orbit-card h-full overflow-hidden ring-0'>
        <CardHeader className='space-y-2'>
          <Skeleton className='bg-primary/10 h-6 w-1/2 rounded-lg' />
          <Skeleton className='bg-foreground/5 h-4 w-1/3 rounded-lg' />
        </CardHeader>
        <CardContent className='space-y-3'>
          <Skeleton className='bg-foreground/5 h-4 w-full rounded-lg' />
          <Skeleton className='bg-foreground/5 h-4 w-5/6 rounded-lg' />
          <Skeleton className='bg-foreground/5 h-4 w-4/5 rounded-lg' />
        </CardContent>
      </Card>
    );
  }

  if (!page) {
    return (
      // `Empty` (shadcn) rather than a centred `Card`: a `flex-col items-center`
      // card shrinks `CardHeader` to min-content, which measured 32px wide by
      // 192px tall — one word per line. `EmptyHeader` carries `max-w-sm`.
      <Empty className='glass orbit-panel orbit-card h-full border-0'>
        <EmptyHeader>
          <EmptyMedia variant='icon' className='glass orbit-pill size-12'>
            <Icons.page className='text-primary size-6' />
          </EmptyMedia>
          <EmptyTitle className='orbit-display text-glow tracking-tight'>Select a page</EmptyTitle>
          <EmptyDescription>
            Pick a page from the list on the left to read it, or create the first one.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <Card className='glass orbit-panel orbit-card glow-border flex h-full flex-col overflow-hidden ring-0'>
      <CardHeader className='shrink-0 border-b border-border/50'>
        <div className='flex items-start justify-between gap-2'>
          <div className='space-y-1.5'>
            <CardTitle className='orbit-display text-glow text-base tracking-tight sm:text-lg'>
              {page.title}
            </CardTitle>
            <CardDescription>Slug: {page.slug}</CardDescription>
          </div>
          <PageHistorySheet key={page.id} page={page} />
        </div>
      </CardHeader>
      <ScrollArea className='flex-1'>
        <CardContent className='py-4'>
          <article className='prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap'>
            {page.content || <span className='text-muted-foreground italic'>No content.</span>}
          </article>
        </CardContent>
      </ScrollArea>
      {backlinks.length > 0 && (
        <div className='shrink-0 border-t border-border/50 px-4 py-3'>
          <p className='text-muted-foreground mb-2 text-[0.6875rem] font-medium tracking-[0.14em] uppercase'>
            Linked from
          </p>
          <div className='flex flex-wrap gap-1.5'>
            {backlinks.map((b) => (
              <button
                key={b.id}
                type='button'
                onClick={() => onSelectPage?.(b.id)}
                className='orbit-chip orbit-chip-cyan orbit-pill px-2.5 py-1 text-xs'
              >
                {b.title}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className='shrink-0 border-t border-border/50 p-4'>
        <AISummaryCard kind='page' refId={page.id} title='Summarize page' />
      </div>
    </Card>
  );
}
