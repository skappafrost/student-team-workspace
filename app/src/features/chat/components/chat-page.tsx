'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import PageContainer from '@/components/layout/page-container';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { LoadingButton } from '@/components/ui/loading-button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { usePresence } from '@/features/presence/hooks/use-presence';
import type { Channel, DMChannel, Message } from '../api/types';
import { CreateChannelPayload } from '../api/types';
import {
  getChannels,
  getDMs,
  getMessages,
  MESSAGES_PAGE_SIZE,
  sendMessage,
  createChannel,
  createDM,
  toggleReaction
} from '../api/service';
import { NewDMDialog } from './new-dm-dialog';
import { channelKeys } from '../api/queries';
import { useChannelWebSocket } from '../utils/use-channel-websocket';
import { ChannelList } from './channel-list';
import { MessageList } from './message-list';
import { MessageInput } from './message-input';
import { CreateChannelDialog } from './create-channel-dialog';

function buildOptimisticMessage(
  content: string,
  channelId: string,
  parentId: string | null = null,
  authorId: string = 'you'
): Message {
  return {
    id: `pending-${crypto.randomUUID()}`,
    channel_id: channelId,
    author_id: authorId,
    content,
    parent_id: parentId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    reactions: []
  };
}

/**
 * The parent id a send may actually use. An optimistic message has no server
 * row, so a reply to one used to carry `pending-<uuid>` and the whole send was
 * answered with 404.
 */
function settledReplyId(message: Message | null): string | null {
  if (!message || message.id.startsWith('pending-')) return null;
  return message.id;
}

export default function ChatPage() {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const meQuery = useQuery<{ id: string } | null>({
    queryKey: ['auth', 'me'],
    queryFn: async () => {
      const res = await fetch('/api/auth/me', { credentials: 'include' });
      if (!res.ok) return null;
      const data = (await res.json().catch(() => ({}))) as { user?: { id: string } | null };
      return data.user ?? null;
    },
    staleTime: 5 * 60 * 1000
  });
  const currentUserId = meQuery.data?.id;

  // "N online" — the third S6 debt. Counts only `online`: an away row is not a
  // claim that someone is at the keyboard, and the server already downgrades a
  // stale online row to away. Guests see nothing at all, because presence is
  // refused to them (a `0 online` badge would be a claim, not an absence).
  const presence = usePresence();
  const onlineCount = [...presence.byUser.values()].filter((row) => row.status === 'online').length;

  const channelsQuery = useQuery<Channel[]>({
    queryKey: channelKeys.list(),
    queryFn: async () => getChannels()
  });

  const dmsQuery = useQuery<DMChannel[]>({
    queryKey: channelKeys.dms(),
    queryFn: getDMs
  });

  const allChannels = useMemo(
    () => [...(channelsQuery.data ?? []), ...(dmsQuery.data ?? [])],
    [channelsQuery.data, dmsQuery.data]
  );

  const selectedChannel = useMemo(
    () => allChannels.find((c) => c.id === selectedId) ?? allChannels[0] ?? null,
    [allChannels, selectedId]
  );

  const selectedDM = useMemo(
    () => dmsQuery.data?.find((d) => d.id === selectedChannel?.id) ?? null,
    [dmsQuery.data, selectedChannel]
  );

  const createDMMutation = useMutation({
    mutationFn: createDM,
    onSuccess: (dm) => {
      void queryClient.invalidateQueries({ queryKey: channelKeys.dms() });
      setSelectedId(dm.id);
      toast.success(`Chat with ${dm.peer_name ?? 'member'} ready`);
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to open DM');
    }
  });

  const [hasMoreHistory, setHasMoreHistory] = useState(false);
  const [loadingEarlier, setLoadingEarlier] = useState(false);

  // Memoized: it is a dependency of `loadEarlier` and an argument to
  // getQueryData/setQueryData. A fresh array per render would re-create the
  // callback on every keystroke in the search box.
  const messagesQueryKey = useMemo(
    () => [...channelKeys.messages(selectedChannel?.id ?? null), searchQuery],
    [selectedChannel?.id, searchQuery]
  );

  const messagesQuery = useQuery<Message[]>({
    queryKey: messagesQueryKey,
    queryFn: async () => {
      if (!selectedChannel) return [];
      const page = await getMessages(selectedChannel.id, {
        q: searchQuery,
        limit: MESSAGES_PAGE_SIZE
      });
      // Set from the page just fetched, never from the cached array: live frames
      // append to the cache, so its length grows past the page size and a
      // recomputed flag would flip at random.
      setHasMoreHistory(page.length === MESSAGES_PAGE_SIZE);
      return page;
    },
    enabled: !!selectedChannel
  });

  const loadEarlier = useCallback(async () => {
    if (!selectedChannel) return;
    const current = queryClient.getQueryData<Message[]>(messagesQueryKey) ?? [];
    const oldest = current[0];
    if (!oldest) return;
    setLoadingEarlier(true);
    try {
      const earlier = await getMessages(selectedChannel.id, {
        q: searchQuery,
        limit: MESSAGES_PAGE_SIZE,
        before: oldest.id
      });
      setHasMoreHistory(earlier.length === MESSAGES_PAGE_SIZE);
      // Prepend in ascending order: the list is chronological and the older rows
      // belong at the top. Kept as the same plain array the websocket lane and
      // the send path already write, so neither has to learn a new cache shape.
      queryClient.setQueryData<Message[]>(messagesQueryKey, (rows = []) => [...earlier, ...rows]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load earlier messages');
      setHasMoreHistory(false);
    } finally {
      setLoadingEarlier(false);
    }
  }, [queryClient, messagesQueryKey, searchQuery, selectedChannel]);

  const createChannelMutation = useMutation({
    mutationFn: createChannel,
    onSuccess: (channel) => {
      void queryClient.invalidateQueries({ queryKey: channelKeys.all });
      setSelectedId(channel.id);
      toast.success('Channel created');
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to create channel');
    }
  });

  const handleCreateChannel = async (payload: CreateChannelPayload) => {
    await createChannelMutation.mutateAsync(payload);
  };

  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      if (!selectedChannel) throw new Error('No channel selected');
      return sendMessage(selectedChannel.id, {
        content,
        // A reply to a message that has not been persisted yet would carry
        // `pending-<uuid>` as its parent_id, which the server answers with 404
        // and the whole send is lost. The reaction path already guards this; the
        // composer did not, and replying fast to your own new message is exactly
        // when it happened.
        parent_id: settledReplyId(replyingTo)
      });
    },
    onMutate: async (content) => {
      if (!selectedChannel) return;
      const key = [...channelKeys.messages(selectedChannel.id), searchQuery];
      await queryClient.cancelQueries({ queryKey: key });
      const optimistic = buildOptimisticMessage(
        content,
        selectedChannel.id,
        settledReplyId(replyingTo),
        currentUserId ?? 'you'
      );
      queryClient.setQueryData<Message[]>(key, (old) => [...(old ?? []), optimistic]);
      return { key, optimisticId: optimistic.id };
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to send message');
    },
    onSettled: (_data, _error, _content, context) => {
      if (context?.key) {
        // Settle by this mutation's own id. Restoring a whole-list snapshot used
        // to resurrect another in-flight send's placeholder (and drop the real
        // row that had already replaced it), because each mutation captured the
        // list as it looked before *its* insert.
        queryClient.setQueryData<Message[]>(context.key, (old) =>
          (old ?? []).filter((m) => m.id !== context.optimisticId)
        );
        void queryClient.invalidateQueries({ queryKey: context.key });
      }
      setDraft('');
      setReplyingTo(null);
    }
  });

  const handleSend = (content: string) => {
    sendMessageMutation.mutate(content);
  };

  const reactionMutation = useMutation({
    mutationFn: async ({ messageId, emoji }: { messageId: string; emoji: string }) =>
      toggleReaction(messageId, emoji),
    onSuccess: (reactions, { messageId }) => {
      if (!selectedChannel) return;
      const key = [...channelKeys.messages(selectedChannel.id), searchQuery];
      queryClient.setQueryData<Message[]>(key, (old) =>
        (old ?? []).map((m) => (m.id === messageId ? { ...m, reactions } : m))
      );
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to react');
    }
  });

  const handleToggleReaction = (message: Message, emoji: string) => {
    if (message.id.startsWith('pending-')) return;
    reactionMutation.mutate({ messageId: message.id, emoji });
  };

  // Typing indicators (F11): map of user_id -> name, cleared after 3s idle.
  const [typingUsers, setTypingUsers] = useState<Record<string, string>>({});
  const typingTimersRef = useRef<Record<string, number>>({});
  const lastTypingSentRef = useRef(0);
  const typingNames = Object.values(typingUsers);
  const typingLine =
    typingNames.length === 0
      ? null
      : `${typingNames.join(', ')} ${typingNames.length === 1 ? 'is' : 'are'} typing…`;

  useEffect(() => {
    // Leaving a channel — or unmounting the view — drops both its typers and the
    // 3s timers that were going to clear them. Without this, a name from the
    // channel you were just reading can sit above the composer of the one you
    // switched to for up to three seconds, and the timer still fires after the
    // component is gone.
    return () => {
      Object.values(typingTimersRef.current).forEach((id) => window.clearTimeout(id));
      typingTimersRef.current = {};
      setTypingUsers({});
    };
  }, [selectedChannel?.id]);

  // Realtime WebSocket: append incoming messages for the selected channel.
  const { sendTyping, status: socketStatus } = useChannelWebSocket({
    channelId: selectedChannel?.id ?? undefined,
    onOpen: () => {
      // Whatever was posted while this tab was offline is missing, and a
      // reconnect is the moment to learn it. Presence already does this; chat
      // did not, so messages sent during an outage stayed invisible in the open
      // tab indefinitely — the list query is `staleTime: 60s` with no polling.
      if (selectedChannel) {
        void queryClient.invalidateQueries({
          queryKey: channelKeys.messages(selectedChannel.id)
        });
      }
    },
    onMessage: (data: unknown) => {
      if (!data || typeof data !== 'object') return;
      const payload = data as {
        type?: string;
        message?: Message;
        message_id?: string;
        reactions?: Message['reactions'];
        channel_id?: string;
        message_ids?: string[];
        user_id?: string;
        user_name?: string;
      };
      if (payload.type === 'typing' && payload.user_id) {
        const uid = payload.user_id;
        if (uid === currentUserId) return;
        setTypingUsers((prev) => ({ ...prev, [uid]: payload.user_name ?? 'Someone' }));
        if (typingTimersRef.current[uid]) {
          window.clearTimeout(typingTimersRef.current[uid]);
        }
        typingTimersRef.current[uid] = window.setTimeout(() => {
          setTypingUsers((prev) => {
            const next = { ...prev };
            delete next[uid];
            return next;
          });
        }, 3000);
        return;
      }
      if (payload.type === 'new_message' && payload.message) {
        const msg = payload.message;
        if (msg.channel_id !== selectedChannel?.id) return;
        // While a search filter is active, don't append non-matching messages.
        if (searchQuery && !msg.content.toLowerCase().includes(searchQuery.toLowerCase())) {
          return;
        }
        void queryClient.setQueryData<Message[]>(
          [...channelKeys.messages(msg.channel_id), searchQuery],
          (old) => {
            const list = old ?? [];
            // The room broadcast includes the author's own socket and the
            // settle-time refetch carries the same row, so this frame can
            // legitimately arrive second. Ordering is not guaranteed either
            // way: `messages.py` broadcasts before the POST has returned.
            if (list.some((m) => m.id === msg.id)) return list;
            return [...list, msg];
          }
        );
      } else if (payload.type === 'reaction_update' && payload.message_id) {
        if (payload.channel_id !== selectedChannel?.id) return;
        const key = [...channelKeys.messages(selectedChannel.id), searchQuery];
        const current = queryClient.getQueryData<Message[]>(key);
        // Patch a row that is already here, and nothing otherwise. Writing an
        // empty list would create cache for a channel whose messages never
        // loaded, and `[]` is a real answer to that query for the whole
        // `staleTime` — the channel would read as emptied rather than unvisited.
        if (!current?.some((m) => m.id === payload.message_id)) return;
        const { message_id, reactions } = payload;
        queryClient.setQueryData<Message[]>(key, (old) =>
          (old ?? []).map((m) => (m.id === message_id ? { ...m, reactions } : m))
        );
      } else if (payload.type === 'message_updated' && payload.message) {
        const msg = payload.message;
        if (msg.channel_id !== selectedChannel?.id) return;
        void queryClient.setQueryData<Message[]>(
          [...channelKeys.messages(msg.channel_id), searchQuery],
          (old) => {
            const list = old ?? [];
            // A row this cache never saw is not a reason to invent one: the list
            // query stays the source of truth, and a message edited from another
            // surface may simply not be loaded here yet.
            if (!list.some((m) => m.id === msg.id)) return list;
            return list.map((m) => (m.id === msg.id ? msg : m));
          }
        );
      } else if (payload.type === 'message_deleted' && payload.message_ids) {
        const channelId = payload.channel_id ?? selectedChannel?.id;
        if (!channelId) return;
        // The id list covers the CASCADE too: deleting a thread parent removes its
        // replies in the database, so naming only the parent would leave ghosts.
        const removed = new Set(payload.message_ids);
        void queryClient.setQueryData<Message[]>(
          [...channelKeys.messages(channelId), searchQuery],
          (old) => {
            const list = old ?? [];
            const kept = list.filter((m) => !removed.has(m.id));
            // Same array back means no re-render for a frame about a row that was
            // not here.
            return kept.length === list.length ? list : kept;
          }
        );
      }
    }
  });

  const throttledSendTyping = useCallback(() => {
    const now = Date.now();
    if (now - lastTypingSentRef.current < 1500) return;
    lastTypingSentRef.current = now;
    sendTyping();
  }, [sendTyping]);

  return (
    <PageContainer
      pageTitle='Chat'
      pageDescription='Workspace channels and messages.'
      pageHeaderAction={
        presence.hidden ? undefined : (
          <Badge
            variant='secondary'
            aria-label='Members online now'
            className='border-primary/30 bg-primary/10 text-primary rounded-full border px-3 py-1 shadow-[0_0_20px_-10px_var(--primary)]'
          >
            {onlineCount} online
          </Badge>
        )
      }
    >
      <div
        className={cn(
          'glass orbit-panel orbit-card relative grid h-[calc(100dvh-10rem)] w-full gap-3 overflow-hidden p-3 sm:p-4 lg:grid-cols-[320px_1fr]'
        )}
      >
        <ChannelList
          channels={channelsQuery.data ?? []}
          dms={dmsQuery.data ?? []}
          dmError={dmsQuery.isError}
          selectedId={selectedChannel?.id ?? null}
          onSelect={setSelectedId}
          action={
            <CreateChannelDialog
              onSubmit={handleCreateChannel}
              isSubmitting={createChannelMutation.isPending}
            />
          }
          dmAction={
            <NewDMDialog
              currentUserId={currentUserId}
              onSubmit={async (userId) => {
                await createDMMutation.mutateAsync(userId);
              }}
              isSubmitting={createDMMutation.isPending}
            />
          }
        />

        <div className='flex min-h-0 flex-col gap-3 overflow-hidden rounded-2xl border border-transparent bg-transparent sm:gap-4'>
          {selectedChannel ? (
            <>
              <header className='glass orbit-panel flex items-center justify-between gap-3 px-4 py-3 sm:px-6'>
                <div className='min-w-0'>
                  <h2 className='orbit-display text-foreground text-glow truncate text-base font-semibold tracking-tight sm:text-lg'>
                    {selectedDM
                      ? (selectedDM.peer_name ?? 'Direct message')
                      : `#${selectedChannel.name}`}
                  </h2>
                  <p className='text-muted-foreground text-xs capitalize'>
                    {selectedDM ? 'Direct message' : `${selectedChannel.type} channel`}
                  </p>
                </div>
                <form
                  role='search'
                  className='flex items-center gap-2'
                  onSubmit={(e) => {
                    e.preventDefault();
                    setSearchQuery(searchInput.trim());
                  }}
                >
                  <label htmlFor='message-search' className='sr-only'>
                    Search messages in this conversation
                  </label>
                  <Input
                    id='message-search'
                    type='search'
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder='Search messages…'
                    className='glass h-8 w-40 rounded-xl text-xs sm:w-56'
                  />
                  {searchQuery ? (
                    <Button
                      type='button'
                      variant='ghost'
                      size='sm'
                      className='h-8 px-2 text-xs'
                      onClick={() => {
                        setSearchInput('');
                        setSearchQuery('');
                      }}
                    >
                      Clear
                    </Button>
                  ) : null}
                </form>
              </header>

              {messagesQuery.isLoading ? (
                <div className='flex flex-1 flex-col gap-4 px-4 py-6'>
                  <Skeleton className='h-16 w-3/4' />
                  <Skeleton className='h-16 w-1/2 self-end' />
                  <Skeleton className='h-16 w-2/3' />
                </div>
              ) : (
                <>
                  {hasMoreHistory ? (
                    // Rendered only when a full page came back, so it is absent
                    // for every seeded-data spec and cannot repaint the tracked
                    // qa-evidence screenshots.
                    <div className='flex justify-center py-1'>
                      <LoadingButton
                        variant='outline'
                        size='sm'
                        loading={loadingEarlier}
                        onClick={() => void loadEarlier()}
                      >
                        <Icons.chevronUp className='mr-1.5 h-4 w-4' />
                        Load earlier
                      </LoadingButton>
                    </div>
                  ) : null}
                  <MessageList
                    messages={messagesQuery.data ?? []}
                    currentUserId={currentUserId}
                    onReply={(message) => {
                      // Replying to a row that has not settled would open a
                      // composer whose send cannot succeed; the payload guard in
                      // the mutation is the second half of the same rule.
                      if (!message.id.startsWith('pending-')) setReplyingTo(message);
                    }}
                    onToggleReaction={handleToggleReaction}
                  />
                </>
              )}

              <div aria-live='polite' className='text-muted-foreground h-4 px-1 text-xs'>
                {typingLine ??
                  // The same slot, the same styling: a list that stopped
                  // updating is the one failure this surface must not let look
                  // like a quiet success. `idle` means no channel is selected,
                  // and `connecting` is the first attempt — neither is worth
                  // interrupting the user for; `reconnecting` and `refused` are.
                  (socketStatus === 'reconnecting'
                    ? 'Connection lost — reconnecting…'
                    : socketStatus === 'refused'
                      ? 'Realtime is off: the server refused this socket. Messages refresh manually.'
                      : null)}
              </div>
              <MessageInput
                value={draft}
                onChange={(v) => {
                  setDraft(v);
                  throttledSendTyping();
                }}
                onSubmit={handleSend}
                placeholder={
                  replyingTo
                    ? `Reply to ${replyingTo.author_name || replyingTo.author_id}...`
                    : selectedDM
                      ? `Message ${selectedDM.peer_name ?? 'direct message'}`
                      : `Message #${selectedChannel.name}`
                }
                disabled={sendMessageMutation.isPending}
                replyingTo={replyingTo ? replyingTo.author_name || replyingTo.author_id : null}
                onCancelReply={() => setReplyingTo(null)}
              />
            </>
          ) : (
            <div className='flex flex-1 items-center justify-center'>
              <p className='text-muted-foreground orbit-pill glass px-5 py-2.5 text-sm'>
                Select a channel to start chatting.
              </p>
            </div>
          )}
        </div>
      </div>
    </PageContainer>
  );
}
