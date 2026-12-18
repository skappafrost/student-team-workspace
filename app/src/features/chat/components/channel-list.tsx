'use client';

import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Icons } from '@/components/icons';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { PresenceDot } from '@/components/ui/presence-dot';
import { usePresence } from '@/features/presence/hooks/use-presence';
import { cn } from '@/lib/utils';
import { Channel, DMChannel } from '../api/types';

interface ChannelListProps {
  channels: Channel[];
  dms?: DMChannel[];
  dmError?: boolean;
  selectedId: string | null;
  onSelect: (id: string) => void;
  action?: React.ReactNode;
  dmAction?: React.ReactNode;
}

export function ChannelList({
  channels,
  dms = [],
  dmError = false,
  selectedId,
  onSelect,
  action,
  dmAction
}: ChannelListProps) {
  const [search, setSearch] = useState('');
  const { byUser, hidden: presenceHidden } = usePresence();
  const showPresence = !presenceHidden;

  const filtered = useMemo(() => {
    if (!search.trim()) return channels;
    const q = search.toLowerCase();
    return channels.filter((c) => c.name.toLowerCase().includes(q));
  }, [channels, search]);

  const filteredDms = useMemo(() => {
    if (!search.trim()) return dms;
    const q = search.toLowerCase();
    return dms.filter((d) => (d.peer_name ?? '').toLowerCase().includes(q));
  }, [dms, search]);

  return (
    <div className='glass orbit-panel flex h-full min-w-0 flex-col gap-4 overflow-hidden p-3 lg:p-4'>
      <div className='flex items-center justify-between gap-3'>
        <div>
          <p className='orbit-display text-foreground text-sm font-semibold tracking-tight'>
            Channels
          </p>
          <p className='text-muted-foreground text-xs'>
            {channels.length} channel{channels.length === 1 ? '' : 's'}
          </p>
        </div>
        <div className='flex items-center gap-2'>
          <Badge
            variant='outline'
            className='border-primary/30 bg-primary/10 text-primary hover:bg-primary/10 hover:text-primary rounded-full border px-3 py-1 text-[0.7rem] tracking-[0.24em] uppercase shadow-[0_0_18px_-10px_var(--primary)]'
          >
            Live
          </Badge>
          {action}
        </div>
      </div>

      <label htmlFor='channel-search' className='sr-only'>
        Search channels
      </label>
      <div className='relative'>
        <Icons.search
          className='text-muted-foreground/70 pointer-events-none absolute top-1/2 left-3 z-10 h-4 w-4 -translate-y-1/2'
          aria-hidden='true'
        />
        <Input
          id='channel-search'
          type='search'
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder='Search channels'
          className='glass text-foreground placeholder:text-muted-foreground/70 w-full pl-10 text-sm'
        />
      </div>

      <div className='flex-1 space-y-2 overflow-y-auto pr-1' aria-label='Channel list' role='list'>
        {filtered.length === 0 ? (
          <p className='text-muted-foreground py-8 text-center text-xs'>No channels found</p>
        ) : null}
        {filtered.map((channel) => {
          const isActive = channel.id === selectedId;
          return (
            <motion.button
              key={channel.id}
              type='button'
              onClick={() => onSelect(channel.id)}
              aria-current={isActive ? 'true' : undefined}
              data-active={isActive ? '' : undefined}
              className='orbit-chat-item focus-visible:ring-primary/50 focus-visible:ring-offset-background group relative flex w-full items-center gap-3 rounded-2xl border border-transparent p-3 text-left focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none'
              role='listitem'
              whileTap={{ scale: 0.98 }}
            >
              <Avatar className='border-primary/20 bg-background/60 text-foreground h-10 w-10 shrink-0 rounded-2xl border'>
                <AvatarFallback className='bg-primary/15 text-primary rounded-2xl text-sm font-medium'>
                  {channel.name.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className='min-w-0 flex-1 space-y-0.5 text-left'>
                <p className='text-foreground truncate text-sm font-semibold'>{channel.name}</p>
                <p className='text-muted-foreground text-xs capitalize'>
                  {channel.type}
                  {channel.is_private && ' · private'}
                </p>
              </div>
              <Icons.chevronRight
                className={cn(
                  'h-4 w-4 shrink-0 transition-opacity',
                  isActive
                    ? 'text-primary opacity-100'
                    : 'text-muted-foreground/50 opacity-0 group-hover:opacity-100'
                )}
                aria-hidden='true'
              />
            </motion.button>
          );
        })}

        {dmAction || filteredDms.length > 0 || dmError ? (
          <div className='pt-3'>
            <div className='flex items-center justify-between gap-2 px-1 pb-2'>
              <p className='text-muted-foreground text-xs font-semibold tracking-[0.18em] uppercase'>
                Direct messages
              </p>
              {dmAction}
            </div>
            <div className='space-y-2' role='list' aria-label='Direct messages'>
              {dmError ? (
                <p className='text-muted-foreground px-1 py-2 text-xs'>
                  Direct messages couldn&apos;t be loaded.
                </p>
              ) : filteredDms.length === 0 ? (
                <p className='text-muted-foreground px-1 py-2 text-xs'>No conversations yet</p>
              ) : (
                filteredDms.map((dm) => {
                  const isActive = dm.id === selectedId;
                  const label = dm.peer_name ?? 'Unknown user';
                  const peerStatus = dm.peer_id ? byUser.get(dm.peer_id)?.status : undefined;
                  return (
                    <motion.button
                      key={dm.id}
                      type='button'
                      onClick={() => onSelect(dm.id)}
                      aria-current={isActive ? 'true' : undefined}
                      data-active={isActive ? '' : undefined}
                      className='orbit-chat-item focus-visible:ring-primary/50 focus-visible:ring-offset-background group relative flex w-full items-center gap-3 rounded-2xl border border-transparent p-3 text-left focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none'
                      role='listitem'
                      whileTap={{ scale: 0.98 }}
                    >
                      <Avatar className='border-primary/20 bg-background/60 text-foreground h-10 w-10 shrink-0 rounded-full border'>
                        <AvatarFallback className='bg-primary/15 text-primary rounded-full text-sm font-medium'>
                          {label.slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                        {showPresence && peerStatus ? <PresenceDot status={peerStatus} /> : null}
                      </Avatar>
                      <div className='min-w-0 flex-1 text-left'>
                        <p className='text-foreground truncate text-sm font-semibold'>{label}</p>
                        <p className='text-muted-foreground text-xs'>Direct message</p>
                      </div>
                    </motion.button>
                  );
                })
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
