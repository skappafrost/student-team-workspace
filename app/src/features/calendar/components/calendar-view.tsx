'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Icons } from '@/components/icons';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription
} from '@/components/ui/sheet';
import { CalendarEvent } from '../api/types';

// react-day-picker is the preferred calendar library per project guidelines.
import { DayPicker, getDefaultClassNames } from 'react-day-picker';
import { format, isSameDay } from 'date-fns';
import { parseNaiveUtc } from '@/lib/naive-utc';
import { cn } from '@/lib/utils';

interface CalendarViewProps {
  events: CalendarEvent[];
  currentMonth: Date;
  onMonthChange: (date: Date) => void;
}

const eventTypeChip: Record<CalendarEvent['event_type'], string> = {
  deadline: 'orbit-chip-amber',
  exam: 'orbit-chip-rose',
  meeting: 'orbit-chip-cyan',
  reminder: 'orbit-chip-violet'
};

const eventTypeVariant: Record<
  CalendarEvent['event_type'],
  'default' | 'secondary' | 'warning' | 'destructive' | 'outline'
> = {
  deadline: 'warning',
  exam: 'destructive',
  meeting: 'default',
  reminder: 'secondary'
};

export function CalendarView({ events, currentMonth, onMonthChange }: CalendarViewProps) {
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const defaultClassNames = getDefaultClassNames();

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const event of events) {
      const date = parseNaiveUtc(event.start_at);
      const key = format(date, 'yyyy-MM-dd');
      const existing = map.get(key) ?? [];
      existing.push(event);
      map.set(key, existing);
    }
    return map;
  }, [events]);

  const selectedEvents = selectedDate
    ? (eventsByDate.get(format(selectedDate, 'yyyy-MM-dd')) ?? [])
    : [];

  const handleDayClick = (date: Date) => {
    setSelectedDate(date);
  };

  return (
    <>
      <CalendarViewShell currentMonth={currentMonth} onMonthChange={onMonthChange}>
        <DayPicker
          month={currentMonth}
          onMonthChange={onMonthChange}
          onDayClick={(day) => handleDayClick(day)}
          showOutsideDays
          className='w-full'
          classNames={{
            // The grid is a real `<table>`: `month_grid` is `w-full`.
            // Do NOT give `week`/`weekdays` `flex` — a flex row inside a
            // width:100% table stops being a table row, so its cells shrink to
            // their content (measured: 7 × 30px) while the header row alone
            // kept the full width. `table-fixed` + `w-full` on the cells is what
            // makes the seven columns equal at any panel width.
            root: cn('w-full', defaultClassNames.root),
            months: cn('relative w-full', defaultClassNames.months),
            month: cn('w-full', defaultClassNames.month),
            nav: cn(
              'pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between px-1',
              defaultClassNames.nav
            ),
            button_previous: cn(
              'glass orbit-pill pointer-events-auto size-8',
              defaultClassNames.button_previous
            ),
            button_next: cn(
              'glass orbit-pill pointer-events-auto size-8',
              defaultClassNames.button_next
            ),
            month_caption: cn(
              'flex h-9 items-center justify-center text-sm font-medium',
              defaultClassNames.month_caption
            ),
            caption_label: cn(
              'orbit-display text-glow text-sm font-semibold tracking-tight',
              defaultClassNames.caption_label
            ),
            month_grid: cn('w-full table-fixed border-collapse', defaultClassNames.month_grid),
            weekdays: cn(defaultClassNames.weekdays),
            weekday: cn(
              'text-muted-foreground h-9 text-center text-[0.7rem] font-medium tracking-[0.14em] uppercase',
              defaultClassNames.weekday
            ),
            week: cn(defaultClassNames.week),
            day: cn(
              'relative align-top border-b border-r border-border/40 p-0 text-left last:border-r-0',
              defaultClassNames.day
            ),
            outside: cn('text-muted-foreground opacity-50', defaultClassNames.outside),
            disabled: cn('text-muted-foreground opacity-50', defaultClassNames.disabled),
            hidden: cn('invisible', defaultClassNames.hidden)
          }}
          components={{
            DayButton: ({ day, ...props }) => {
              const date = day.date;
              const key = format(date, 'yyyy-MM-dd');
              const dayEvents = eventsByDate.get(key) ?? [];
              const today = isSameDay(date, new Date());
              const selected = selectedDate !== null && isSameDay(date, selectedDate);
              return (
                <button
                  {...props}
                  type='button'
                  aria-pressed={selected}
                  onClick={() => handleDayClick(date)}
                  className={cn(
                    'group/day flex h-full min-h-[104px] w-full flex-col items-start justify-start gap-1 p-1.5 text-left transition-colors',
                    'hover:bg-primary/10 focus-visible:ring-primary/60 focus-visible:ring-2 focus-visible:ring-inset focus-visible:outline-none',
                    today && 'bg-primary/5',
                    selected && 'bg-primary/10 ring-primary ring-2 ring-inset'
                  )}
                >
                  <span
                    className={cn(
                      'flex size-6 shrink-0 items-center justify-center rounded-full text-xs tabular-nums transition-colors',
                      today &&
                        'bg-primary text-primary-foreground font-semibold shadow-[0_0_16px_-2px_var(--primary)]',
                      selected && !today && 'bg-accent/20 text-accent-foreground'
                    )}
                  >
                    {format(date, 'd')}
                  </span>
                  <div className='flex w-full min-w-0 flex-col gap-0.5'>
                    {dayEvents.slice(0, 3).map((event) => (
                      <EventChip key={event.occurrence_id ?? event.id} event={event} />
                    ))}
                    {dayEvents.length > 3 && (
                      <span className='text-muted-foreground text-[10px]'>
                        +{dayEvents.length - 3} more
                      </span>
                    )}
                  </div>
                </button>
              );
            }
          }}
        />
      </CalendarViewShell>

      <Sheet open={!!selectedDate} onOpenChange={() => setSelectedDate(null)}>
        <SheetContent side='right' className='orbit-panel border-primary/20 sm:max-w-md'>
          <SheetHeader>
            <SheetTitle className='orbit-display tracking-tight'>
              {selectedDate ? format(selectedDate, 'EEEE, MMMM do') : 'Day details'}
            </SheetTitle>
            <SheetDescription>
              {selectedEvents.length === 0
                ? 'No events for this day.'
                : `${selectedEvents.length} event${selectedEvents.length === 1 ? '' : 's'}`}
            </SheetDescription>
          </SheetHeader>
          <div className='mt-4 flex flex-col gap-3'>
            {selectedEvents.map((event) => (
              <EventCard key={event.occurrence_id ?? event.id} event={event} />
            ))}
            {selectedEvents.length === 0 && (
              <div className='text-muted-foreground text-sm'>
                Click &quot;New event&quot; to add one.
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

function CalendarViewShell({
  children,
  currentMonth,
  onMonthChange
}: {
  children: React.ReactNode;
  currentMonth: Date;
  onMonthChange: (date: Date) => void;
}) {
  return (
    <div className='flex flex-col gap-4'>
      {/* The page header already renders the primary "New event" action; this
          row used to render a second one, so the screen carried two identical
          red buttons. Month label left, navigation right. */}
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <div className='flex items-center gap-2'>
          <Icons.calendar className='text-primary size-4' />
          <span className='orbit-display text-foreground text-glow text-sm font-semibold tracking-tight'>
            {format(currentMonth, 'MMMM yyyy')}
          </span>
        </div>
        <Button variant='outline' size='sm' onClick={() => onMonthChange(new Date())}>
          Today
        </Button>
      </div>
      <div className='glass orbit-panel orbit-card p-2 sm:p-4'>{children}</div>
    </div>
  );
}

function EventChip({ event }: { event: CalendarEvent }) {
  const recurring = event.recurrence && event.recurrence !== 'none';
  return (
    <Badge
      variant='outline'
      className={cn(
        'orbit-chip w-full justify-start truncate rounded-md px-1.5 text-[0.7rem] font-medium',
        eventTypeChip[event.event_type]
      )}
      title={recurring ? `Repeats ${event.recurrence}` : undefined}
    >
      {recurring && <span aria-hidden='true'>↻&nbsp;</span>}
      <span className='truncate'>{event.title}</span>
    </Badge>
  );
}

function EventCard({ event }: { event: CalendarEvent }) {
  const start = parseNaiveUtc(event.start_at);
  return (
    <div className='glass glow-border p-3 text-sm'>
      <div className='flex items-start justify-between gap-2'>
        <div className='min-w-0 flex-1'>
          <div className='text-foreground truncate font-medium'>{event.title}</div>
          {event.description && (
            <div className='text-muted-foreground mt-1 line-clamp-2 text-xs'>
              {event.description}
            </div>
          )}
        </div>
        <Badge
          variant={eventTypeVariant[event.event_type]}
          className={cn('orbit-chip rounded-md capitalize', eventTypeChip[event.event_type])}
        >
          {event.event_type}
        </Badge>
      </div>
      <div className='text-muted-foreground mt-2 text-xs'>
        {event.all_day ? 'All day' : format(start, 'h:mm a')}
      </div>
    </div>
  );
}
