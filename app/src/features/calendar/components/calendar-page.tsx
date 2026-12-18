'use client';

import { useCallback, useEffect, useState } from 'react';
import PageContainer from '@/components/layout/page-container';
import { Icons } from '@/components/icons';
import { startOfMonth, endOfMonth } from 'date-fns';
import { toast } from 'sonner';
import { CalendarView } from './calendar-view';
import { CreateEventDialog } from './create-event-dialog';
import { CalendarEvent, CreateEventPayload } from '../api/types';
import { createEvent, getEvents } from '../api/service';

export default function CalendarPage() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const refresh = useCallback(async () => {
    try {
      const start = startOfMonth(currentMonth).toISOString();
      const end = endOfMonth(currentMonth).toISOString();
      const data = await getEvents({ start, end });
      setEvents(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load events');
    }
  }, [currentMonth]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleCreate = async (payload: CreateEventPayload) => {
    setIsSubmitting(true);
    try {
      const event = await createEvent(payload);
      setEvents((prev) => [...prev, event]);
      toast.success('Event created');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create event');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PageContainer
      pageTitle='Calendar'
      pageDescription='Manage your workspace events.'
      pageHeaderAction={
        <CreateEventDialog onSubmit={handleCreate} isSubmitting={isSubmitting}>
          <button
            type='button'
            className='bg-primary text-primary-foreground shadow-[0_0_28px_-8px_var(--primary)] hover:bg-primary/90 focus-visible:ring-ring inline-flex h-9 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-all hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50'
          >
            <Icons.add className='size-4' aria-hidden='true' />
            New event
          </button>
        </CreateEventDialog>
      }
    >
      <CalendarView events={events} currentMonth={currentMonth} onMonthChange={setCurrentMonth} />
    </PageContainer>
  );
}
