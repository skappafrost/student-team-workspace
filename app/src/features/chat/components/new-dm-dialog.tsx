'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Icons } from '@/components/icons';
import { PresenceDot } from '@/components/ui/presence-dot';
import { usePresence } from '@/features/presence/hooks/use-presence';
import { orderByPresence } from '@/features/presence/lib/order';
import { getWorkspaceDirectory } from '@/features/workspace/service';
import type { DirectoryEntry } from '@/features/workspace/types';

interface NewDMDialogProps {
  currentUserId?: string;
  onSubmit: (userId: string) => Promise<unknown>;
  isSubmitting?: boolean;
}

export function NewDMDialog({ currentUserId, onSubmit, isSubmitting }: NewDMDialogProps) {
  const [open, setOpen] = useState(false);
  const { byUser, hidden: presenceHidden } = usePresence();

  // The directory, not the admin-only member list: a plain member used to get
  // "couldn't load members" here for exactly the reason FE-11 recorded (S6 debt).
  const directoryQuery = useQuery<DirectoryEntry[]>({
    queryKey: ['workspace', 'directory'],
    queryFn: getWorkspaceDirectory,
    enabled: open
  });

  const others = (directoryQuery.data ?? []).filter((entry) => entry.userId !== currentUserId);

  // Online first, then away, dnd, offline — sourced from Zulip's buddy list
  // (`usages.json`). Guests skip it: they cannot see presence, so ordering by an
  // invisible attribute would look random.
  const ordered = presenceHidden
    ? others
    : orderByPresence(
        others,
        (entry) => byUser.get(entry.userId)?.status,
        (entry) => entry.displayName
      );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            variant='ghost'
            size='sm'
            className='h-6 gap-1 px-2 text-xs'
            aria-label='New direct message'
          />
        }
      >
        <Icons.add className='size-3' />
        New
      </DialogTrigger>
      <DialogContent className='glass orbit-panel sm:max-w-md'>
        <DialogHeader>
          <DialogTitle className='orbit-display tracking-tight'>New direct message</DialogTitle>
          <DialogDescription>Pick a workspace member to chat with privately.</DialogDescription>
        </DialogHeader>
        <div className='max-h-64 space-y-1 overflow-y-auto pr-1' role='list'>
          {directoryQuery.isLoading ? (
            <p className='text-muted-foreground py-4 text-center text-sm'>Loading members…</p>
          ) : directoryQuery.isError ? (
            <p className='text-muted-foreground py-4 text-center text-sm'>
              Couldn&apos;t load the member list. Try again in a moment.
            </p>
          ) : ordered.length === 0 ? (
            <p className='text-muted-foreground py-4 text-center text-sm'>No other members yet.</p>
          ) : (
            ordered.map((entry) => {
              const status = byUser.get(entry.userId)?.status;
              return (
                <div key={entry.userId} role='listitem'>
                  <button
                    type='button'
                    disabled={isSubmitting}
                    onClick={async () => {
                      await onSubmit(entry.userId);
                      setOpen(false);
                    }}
                    className='orbit-chat-item hover:bg-primary/10 focus-visible:ring-primary/50 flex w-full items-center gap-3 rounded-xl border border-transparent px-3 py-2 text-left focus-visible:ring-2 focus-visible:outline-none'
                  >
                    <Avatar className='size-8'>
                      <AvatarFallback className='bg-primary/15 text-primary text-xs font-semibold'>
                        {entry.displayName.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                      {/* No dot for a guest: presence is refused to them, and a grey
                          "offline" ring would state something nobody measured. */}
                      {!presenceHidden && status ? <PresenceDot status={status} /> : null}
                    </Avatar>
                    <span className='text-foreground text-sm font-medium'>{entry.displayName}</span>
                  </button>
                </div>
              );
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
