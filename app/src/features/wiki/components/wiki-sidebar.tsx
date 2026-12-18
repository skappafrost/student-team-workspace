'use client';

import { Icons } from '@/components/icons';
import { LoadingButton } from '@/components/ui/loading-button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import type { WikiPageSummary } from '../api/types';
import { PageTreeList } from './page-tree';

interface WikiSidebarProps {
  pages: WikiPageSummary[];
  recentPages: WikiPageSummary[];
  selectedId: string | null;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSelect: (id: string) => void;
  onCreatePage: () => void;
  isCreating?: boolean;
}

export function WikiSidebar({
  pages,
  recentPages,
  selectedId,
  searchQuery,
  onSearchChange,
  onSelect,
  onCreatePage,
  isCreating
}: WikiSidebarProps) {
  const isSearching = searchQuery.trim() !== '';
  return (
    <div className='glass orbit-panel orbit-card flex h-full flex-col overflow-hidden'>
      <div className='flex items-center justify-between gap-2 border-b border-border/50 px-3 py-2.5 text-sm font-medium'>
        <span className='orbit-display text-foreground text-glow text-xs font-semibold tracking-[0.14em] uppercase'>
          Pages
        </span>
        <LoadingButton
          variant='ghost'
          size='icon'
          className='hover:bg-primary/15 hover:text-primary size-7 transition-colors'
          onClick={onCreatePage}
          loading={isCreating ?? false}
          aria-label='New page'
          title='New page'
        >
          <Icons.add className='size-4' />
        </LoadingButton>
      </div>

      <div className='space-y-2 px-3 py-2'>
        <div className='relative'>
          <Icons.search className='text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 z-10 size-4 -translate-y-1/2' />
          <Input
            type='text'
            placeholder='Search pages...'
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className='bg-background/40 border-border/60 focus-visible:border-primary/60 pl-9 text-sm'
          />
        </div>

        {searchQuery.trim() === '' && recentPages.length > 0 && (
          <div className='space-y-1.5'>
            <h4 className='text-muted-foreground text-[0.6875rem] font-medium tracking-[0.14em] uppercase'>
              Recent
            </h4>
            <ScrollArea className='h-auto max-h-[160px]'>
              <div className='flex flex-col gap-0.5'>
                {recentPages.map((page) => (
                  <button
                    key={page.id}
                    type='button'
                    onClick={() => onSelect(page.id)}
                    data-active={selectedId === page.id ? 'true' : undefined}
                    className='orbit-tree-row flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm'
                  >
                    <Icons.clock className='text-muted-foreground size-4 shrink-0' />
                    <span className='truncate'>{page.title}</span>
                  </button>
                ))}
              </div>
            </ScrollArea>
          </div>
        )}
      </div>

      <ScrollArea className='flex-1 px-2 pb-2'>
        {pages.length === 0 ? (
          <Empty className='glass orbit-card border-0 py-8'>
            <EmptyHeader>
              <EmptyTitle className='orbit-display tracking-tight'>
                {isSearching ? 'No pages match' : 'No pages yet'}
              </EmptyTitle>
              <EmptyDescription>
                {isSearching
                  ? 'Try a different search term.'
                  : 'Create the first page to start documenting this workspace.'}
              </EmptyDescription>
            </EmptyHeader>
            {!isSearching && (
              <LoadingButton
                size='sm'
                className='mt-2 gap-1 shadow-[0_0_24px_-8px_var(--primary)]'
                onClick={onCreatePage}
                loading={isCreating ?? false}
              >
                <Icons.add className='size-4' />
                New page
              </LoadingButton>
            )}
          </Empty>
        ) : (
          <PageTreeList pages={pages} selectedId={selectedId} onSelect={onSelect} />
        )}
      </ScrollArea>
    </div>
  );
}
