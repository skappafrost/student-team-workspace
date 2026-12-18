'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { SidebarTrigger } from '../ui/sidebar';
import { Separator } from '../ui/separator';
import { Breadcrumbs } from '../breadcrumbs';
import SearchInput from '../search-input';
import { AISearchTrigger } from '@/features/ai/components/ai-search';
import { ThemeSelector } from '../themes/theme-selector';
import { ThemeModeToggle } from '../themes/theme-mode-toggle';
import { UserMenu } from './user-menu';
import { NotificationCenter } from '@/features/notifications/components/notification-center';
import { type SessionUser } from '@/lib/auth';

export default function Header({ user }: { user: SessionUser }) {
  const [scrolled, setScrolled] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={cn(
        'glass glow-border orbit-shell-header sticky top-3 z-20 mx-3 mt-3 flex h-16 shrink-0 items-center justify-between gap-2 rounded-2xl px-2 md:mx-4 md:mt-4 md:h-14',
        scrolled && 'orbit-shell-header-scrolled'
      )}
    >
      <div className='flex min-w-0 items-center gap-2 px-2'>
        <SidebarTrigger className='-ml-1' />
        <Separator orientation='vertical' className='mr-2 h-4 data-vertical:self-center' />
        <Breadcrumbs />
      </div>

      <div className='flex items-center gap-1.5 px-1 sm:gap-2 sm:px-2'>
        <div className='hidden md:flex md:w-40 lg:w-64'>
          <AISearchTrigger />
        </div>
        <div className='hidden md:flex'>
          <SearchInput />
        </div>
        <ThemeModeToggle />
        <div className='hidden sm:block'>
          <ThemeSelector />
        </div>
        <UserMenu user={user} />
        <NotificationCenter />
      </div>
    </header>
  );
}
