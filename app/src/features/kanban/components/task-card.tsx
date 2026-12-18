'use client';

import TiltCard from '@/components/orbit/tilt-card';
import { Badge } from '@/components/ui/badge';
import { KanbanItem } from '@/components/ui/kanban';
import { cn } from '@/lib/utils';
import type { Task, TaskPriority } from '../api/types';

const PRIORITY_CHIP: Record<TaskPriority, string> = {
  low: 'orbit-chip-mint',
  medium: 'orbit-chip-violet',
  high: 'orbit-chip-amber',
  urgent: 'orbit-chip-rose'
};

interface TaskCardProps extends Omit<React.ComponentProps<typeof KanbanItem>, 'value'> {
  task: Task;
  onOpen?: () => void;
}

export function TaskCard({ task, onOpen, ...props }: TaskCardProps) {
  return (
    <KanbanItem
      value={task.id}
      {...props}
      render={
        <div
          className='orbit-kanban-card glass glow-border focus-visible:ring-primary/50 cursor-pointer p-3 focus-visible:ring-2 focus-visible:outline-none'
          role='button'
          tabIndex={0}
          aria-label={`Open details for ${task.title}`}
          onClick={() => onOpen?.()}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              onOpen?.();
            }
          }}
        />
      }
    >
      <TiltCard maxTilt={4} className='flex flex-col gap-2'>
        <div className='flex items-center justify-between gap-2'>
          <span className='text-foreground line-clamp-1 text-sm font-medium'>{task.title}</span>
          <Badge
            variant='outline'
            className={cn(
              'orbit-chip pointer-events-none h-5 rounded-md px-1.5 text-[11px] capitalize',
              PRIORITY_CHIP[task.priority]
            )}
          >
            {task.priority}
          </Badge>
        </div>
        {task.description && (
          <p className='text-muted-foreground line-clamp-2 text-xs'>{task.description}</p>
        )}
      </TiltCard>
    </KanbanItem>
  );
}
