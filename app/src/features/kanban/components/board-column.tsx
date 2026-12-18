'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { KanbanColumn, KanbanColumnHandle } from '@/components/ui/kanban';
import type { Task, TaskStatus } from '../api/types';
import { QuickAddCard } from './quick-add-card';
import { TaskCard } from './task-card';

interface TaskColumnProps extends Omit<React.ComponentProps<typeof KanbanColumn>, 'children'> {
  value: TaskStatus;
  label: string;
  tasks: Task[];
  onAdd: (title: string) => void;
  onOpen: (taskId: string) => void;
}

export function TaskColumn({ value, label, tasks, onAdd, onOpen, ...props }: TaskColumnProps) {
  return (
    <KanbanColumn
      value={value}
      className='orbit-kanban-column glass orbit-panel w-full shrink-0 md:w-[320px]'
      {...props}
    >
      <div className='flex items-center justify-between gap-2 px-0.5 pt-0.5'>
        <div className='flex items-center gap-2'>
          <span
            aria-hidden='true'
            className='from-primary to-accent h-4 w-1 rounded-full bg-linear-to-b shadow-[0_0_12px_var(--primary)]'
          />
          <span className='orbit-display text-foreground text-sm font-semibold tracking-tight'>
            {label}
          </span>
          <Badge
            variant='outline'
            className='orbit-chip orbit-chip-cyan pointer-events-none rounded-full px-2 text-[0.7rem] tabular-nums'
          >
            {tasks.length}
          </Badge>
        </div>
        <KanbanColumnHandle render={<Button variant='ghost' size='icon' />}>
          <Icons.gripVertical className='h-4 w-4' />
        </KanbanColumnHandle>
      </div>
      <div className='flex flex-col gap-2 p-0.5'>
        {tasks.map((task) => (
          <TaskCard key={task.id} task={task} onOpen={() => onOpen(task.id)} />
        ))}
      </div>
      <QuickAddCard onAdd={onAdd} />
    </KanbanColumn>
  );
}
