'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useRouter } from 'next/navigation';
import { useCallback } from 'react';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { notificationKeys, notificationsQueryOptions } from '../api/queries';
import { markAllNotificationsAsRead, markNotificationAsRead } from '../api/service';
import { Notification as NotificationType, NotificationStatus } from '../api/types';
import { parseNaiveUtc } from '@/lib/naive-utc';

const formatDate = (date: string | Date): string => {
  const d = typeof date === 'string' ? parseNaiveUtc(date) : date;
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;

  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const badgeVariantByType: Record<
  NotificationType['type'],
  'default' | 'secondary' | 'destructive' | 'warning'
> = {
  info: 'secondary',
  success: 'default',
  warning: 'warning',
  danger: 'destructive'
};

interface NotificationListProps {
  filter?: NotificationStatus | 'all';
}

export function NotificationList({ filter = 'all' }: NotificationListProps) {
  // Plain useQuery, not useSuspenseQuery: the suspense form fetches during
  // server render, where the relative '/api/notifications' URL cannot be
  // parsed, and the page dies on the global error boundary. file-list.tsx
  // documents the same React #419 failure for the same reason.
  const {
    data: notifications = [],
    isPending,
    isError,
    error,
    refetch
  } = useQuery(notificationsQueryOptions());
  const queryClient = useQueryClient();
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion() === true;

  const markReadMutation = useMutation({
    mutationFn: markNotificationAsRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
      toast.success('Marked as read');
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to mark as read');
    }
  });

  const markAllReadMutation = useMutation({
    mutationFn: markAllNotificationsAsRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
      toast.success('All notifications marked as read');
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to mark all as read');
    }
  });

  const handleMarkAsRead = useCallback(
    (id: string) => {
      markReadMutation.mutate(id);
    },
    [markReadMutation]
  );

  const handleMarkAllAsRead = useCallback(() => {
    markAllReadMutation.mutate();
  }, [markAllReadMutation]);

  const visibleNotifications =
    filter === 'all' ? notifications : notifications.filter((n) => n.status === filter);

  const unreadCount = notifications.filter((n) => n.status === 'unread').length;

  if (isPending) {
    return (
      <div className='flex flex-col gap-3'>
        <div className='glass orbit-panel orbit-card h-24 animate-pulse' />
        <div className='glass orbit-panel orbit-card h-24 animate-pulse' />
        <div className='glass orbit-panel orbit-card h-24 animate-pulse' />
        <span className='sr-only'>Loading notifications</span>
      </div>
    );
  }

  // Without this branch a failed fetch would fall through to "No
  // notifications", which reports an empty inbox rather than a broken one.
  if (isError) {
    return (
      <Empty className='glass orbit-panel orbit-card border-0 py-16'>
        <EmptyHeader>
          <EmptyMedia variant='icon' className='orbit-chip orbit-chip-rose size-12 rounded-full'>
            <Icons.warning className='size-6' />
          </EmptyMedia>
          <EmptyTitle>Failed to load notifications</EmptyTitle>
          <EmptyDescription>
            {error instanceof Error ? error.message : 'Something went wrong.'}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant='outline' size='sm' onClick={() => refetch()}>
            Try again
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  if (notifications.length === 0) {
    return (
      <div className='glass orbit-panel orbit-card flex flex-col items-center justify-center py-16'>
        <Icons.notification className='text-primary mb-3 h-10 w-10 drop-shadow-[0_0_14px_var(--primary)]' />
        <p className='text-muted-foreground text-sm'>No notifications</p>
      </div>
    );
  }

  return (
    <div className='space-y-4'>
      <div className='flex items-center justify-between'>
        <p className='text-muted-foreground flex items-center gap-2 text-sm'>
          {unreadCount > 0 ? (
            <>
              <span aria-hidden className='orbit-unread-dot inline-block size-1.5 rounded-full' />
              {`${unreadCount} unread`}
            </>
          ) : (
            'All caught up'
          )}
        </p>
        {unreadCount > 0 && (
          <Button
            variant='outline'
            size='sm'
            onClick={handleMarkAllAsRead}
            disabled={markAllReadMutation.isPending}
          >
            {markAllReadMutation.isPending ? (
              <Icons.spinner className='mr-2 h-4 w-4 animate-spin' />
            ) : null}
            Mark all as read
          </Button>
        )}
      </div>
      <div className='flex flex-col gap-3'>
        <AnimatePresence initial={false}>
          {visibleNotifications.map((notification) => (
            <motion.div
              key={notification.id}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={
                shouldReduceMotion ? { duration: 0 } : { duration: 0.22, ease: 'easeOut' }
              }
            >
              <Card
                role={notification.link ? 'link' : undefined}
                tabIndex={notification.link ? 0 : undefined}
                data-unread={notification.status === 'unread' ? 'true' : undefined}
                onClick={() => {
                  if (notification.status === 'unread') handleMarkAsRead(notification.id);
                  if (notification.link) router.push(notification.link);
                }}
                onKeyDown={(e) => {
                  if (notification.link && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    if (notification.status === 'unread') handleMarkAsRead(notification.id);
                    router.push(notification.link);
                  }
                }}
                className={`glass orbit-panel orbit-notice-card ring-0 ${
                  notification.link ? 'cursor-pointer' : ''
                }`}
              >
                <CardContent className='p-4'>
                  <div className='flex items-start justify-between gap-4'>
                    <div className='min-w-0 flex-1 space-y-1'>
                      <div className='flex items-center gap-2'>
                        {notification.status === 'unread' && (
                          <span
                            aria-hidden
                            className='orbit-unread-dot size-1.5 shrink-0 rounded-full'
                          />
                        )}
                        <h3
                          className={
                            notification.status === 'unread'
                              ? 'text-foreground orbit-display font-semibold tracking-tight'
                              : 'text-muted-foreground orbit-display font-medium tracking-tight'
                          }
                        >
                          {notification.title}
                        </h3>
                        <Badge
                          variant={badgeVariantByType[notification.type]}
                          className='orbit-pill'
                        >
                          {notification.type}
                        </Badge>
                      </div>
                      <p className='text-muted-foreground text-sm'>{notification.body}</p>
                      <p className='text-muted-foreground/60 text-xs'>
                        {formatDate(notification.createdAt)}
                      </p>
                    </div>
                    {notification.status === 'unread' && (
                      <Button
                        variant='ghost'
                        size='icon'
                        className='hover:bg-primary/15 hover:text-primary h-8 w-8 shrink-0 transition-colors'
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMarkAsRead(notification.id);
                        }}
                        disabled={markReadMutation.isPending}
                        aria-label='Mark as read'
                      >
                        {markReadMutation.isPending ? (
                          <Icons.spinner className='h-4 w-4 animate-spin' />
                        ) : (
                          <Icons.check className='h-4 w-4' />
                        )}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
