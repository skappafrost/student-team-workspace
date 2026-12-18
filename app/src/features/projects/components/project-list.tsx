'use client';

import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { Icons } from '@/components/icons';
import TiltCard from '@/components/orbit/tilt-card';
import { cn } from '@/lib/utils';
import { Project, ProjectStatus } from '../types';

const STATUS_CHIP: Record<ProjectStatus, string> = {
  active: 'orbit-chip-mint',
  archived: 'orbit-chip-amber',
  completed: 'orbit-chip-cyan'
};

function StatusBadge({ status }: { status: ProjectStatus }) {
  const variant: Record<ProjectStatus, { icon: keyof typeof Icons; chip: string }> = {
    active: { icon: 'check', chip: STATUS_CHIP.active },
    archived: { icon: 'archive', chip: STATUS_CHIP.archived },
    completed: { icon: 'circleCheck', chip: STATUS_CHIP.completed }
  };

  const { icon, chip } = variant[status] ?? variant.active;
  const Icon = Icons[icon];

  return (
    <span
      className={cn(
        'orbit-chip orbit-pill inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium',
        chip
      )}
    >
      <Icon className='size-3.5' />
      {status}
    </span>
  );
}

function ProjectCard({ project }: { project: Project }) {
  return (
    <TiltCard maxTilt={4} className='h-full'>
      <Card className='glass orbit-panel orbit-card glow-border orbit-project-card h-full ring-0'>
        <CardHeader className='pb-2'>
          <div className='flex items-start justify-between gap-3'>
            <CardTitle className='orbit-display text-glow line-clamp-1 text-base tracking-tight'>
              {project.name}
            </CardTitle>
            <StatusBadge status={project.status} />
          </div>
          <CardDescription className='line-clamp-2'>
            {project.description || 'No description'}
          </CardDescription>
        </CardHeader>
        <CardContent className='text-muted-foreground pt-0 text-xs'>
          <div className='flex items-center gap-4'>
            <span>Created {new Date(project.created_at).toLocaleDateString()}</span>
          </div>
        </CardContent>
      </Card>
    </TiltCard>
  );
}

function ProjectGridSkeleton() {
  return (
    <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
      {Array.from({ length: 6 }).map((_, i) => (
        <Card key={i} className='glass orbit-panel orbit-card h-40 ring-0'>
          <CardHeader className='pb-2'>
            <Skeleton className='bg-primary/10 h-5 w-3/5 rounded-lg' />
            <Skeleton className='bg-foreground/5 mt-2 h-4 w-full rounded-lg' />
            <Skeleton className='bg-foreground/5 mt-1 h-4 w-4/5 rounded-lg' />
          </CardHeader>
        </Card>
      ))}
    </div>
  );
}

export interface ProjectListProps {
  projects: Project[];
  isLoading: boolean;
  /** Optional CTA rendered inside the empty state (e.g. CreateProjectDialog). */
  emptyAction?: React.ReactNode;
}

export function ProjectList({ projects, isLoading, emptyAction }: ProjectListProps) {
  const shouldReduceMotion = useReducedMotion() === true;

  if (isLoading) {
    return <ProjectGridSkeleton />;
  }

  if (projects.length === 0) {
    return (
      <Empty className='glass orbit-panel orbit-card border-0 py-16'>
        <EmptyHeader>
          <EmptyMedia variant='icon' className='glass orbit-pill size-12'>
            <Icons.kanban className='text-primary size-6' />
          </EmptyMedia>
          <EmptyTitle className='orbit-display text-glow tracking-tight'>
            No projects yet
          </EmptyTitle>
          <EmptyDescription>
            Create your first project to start organizing work for this workspace.
          </EmptyDescription>
        </EmptyHeader>
        {emptyAction ? <EmptyContent>{emptyAction}</EmptyContent> : null}
      </Empty>
    );
  }

  return (
    <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
      <AnimatePresence mode='popLayout' initial={false}>
        {projects.map((project, index) => (
          <motion.div
            key={project.id}
            layout={!shouldReduceMotion}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.96 }}
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : {
                    duration: 0.24,
                    ease: [0.16, 1, 0.3, 1],
                    delay: Math.min(index, 6) * 0.02
                  }
            }
            className='h-full'
          >
            <ProjectCard project={project} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
