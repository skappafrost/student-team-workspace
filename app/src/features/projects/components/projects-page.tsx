'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'motion/react';
import PageContainer from '@/components/layout/page-container';
import { ProjectList } from './project-list';
import { CreateProjectDialog } from './create-project-dialog';
import { getProjects, createProject } from '../service';
import { Project, ProjectStatus, CreateProjectPayload } from '../types';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';

const STATUS_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
  { value: 'archived', label: 'Archived' }
] as const;

type StatusFilter = (typeof STATUS_FILTERS)[number]['value'];

function StatusFilterPills({
  value,
  onChange
}: {
  value: StatusFilter;
  onChange: (value: StatusFilter) => void;
}) {
  const shouldReduceMotion = useReducedMotion() === true;

  return (
    <LayoutGroup id='project-status-filter'>
      <div
        role='tablist'
        aria-label='Filter projects by status'
        className='glass orbit-pill inline-flex flex-wrap items-center gap-1 p-1'
      >
        {STATUS_FILTERS.map((filter) => {
          const active = value === filter.value;
          return (
            <button
              key={filter.value}
              type='button'
              role='tab'
              aria-selected={active}
              onClick={() => onChange(filter.value)}
              className={cn(
                'orbit-pill focus-visible:ring-primary/60 relative isolate px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none',
                active ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {active &&
                (shouldReduceMotion ? (
                  <span
                    aria-hidden='true'
                    className='bg-primary absolute inset-0 -z-10 rounded-full'
                  />
                ) : (
                  <motion.span
                    aria-hidden='true'
                    layoutId='project-status-indicator'
                    className='bg-primary absolute inset-0 -z-10 rounded-full shadow-[0_0_24px_-6px_var(--primary)]'
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                ))}
              <span className='relative'>{filter.label}</span>
            </button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const shouldReduceMotion = useReducedMotion() === true;

  const filteredProjects =
    statusFilter === 'all'
      ? projects
      : projects.filter((project) => project.status === (statusFilter as ProjectStatus));

  useEffect(() => {
    let isMounted = true;
    void (async () => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const data = await getProjects();
        if (!isMounted) return;
        setProjects(data);
      } catch (err) {
        if (!isMounted) return;
        setLoadError(err instanceof Error ? err.message : 'Failed to load projects');
      } finally {
        if (isMounted) setIsLoading(false);
      }
    })();
    return () => {
      isMounted = false;
    };
  }, [reloadKey]);

  const handleCreate = async (payload: CreateProjectPayload) => {
    setIsSubmitting(true);
    try {
      const project = await createProject(payload);
      setProjects((prev) => [...prev, project]);
      toast.success('Project created');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create project');
    } finally {
      setIsSubmitting(false);
    }
  };

  const showFilteredEmpty =
    !loadError && !isLoading && projects.length > 0 && filteredProjects.length === 0;

  return (
    <PageContainer
      pageTitle='Projects'
      pageDescription='Manage projects for this workspace.'
      pageHeaderAction={<CreateProjectDialog onSubmit={handleCreate} isSubmitting={isSubmitting} />}
    >
      <div className='mb-4'>
        <StatusFilterPills value={statusFilter} onChange={setStatusFilter} />
      </div>
      {loadError ? (
        <div
          role='alert'
          className='glass orbit-panel orbit-card border-destructive/30 flex items-start gap-3 p-4'
        >
          <Icons.alertCircle className='text-destructive mt-0.5 size-5 shrink-0' />
          <div className='flex-1'>
            <p className='text-sm font-medium'>Could not load projects</p>
            <p className='text-muted-foreground text-sm'>{loadError}</p>
          </div>
          <Button variant='outline' size='sm' onClick={() => setReloadKey((k) => k + 1)}>
            Retry
          </Button>
        </div>
      ) : showFilteredEmpty ? (
        <AnimatePresence mode='wait' initial={false}>
          <motion.p
            key={`empty-${statusFilter}`}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.2, ease: 'easeOut' }}
            className='text-muted-foreground py-12 text-center text-sm'
          >
            No {statusFilter} projects in this workspace.
          </motion.p>
        </AnimatePresence>
      ) : (
        <ProjectList
          projects={filteredProjects}
          isLoading={isLoading}
          emptyAction={<CreateProjectDialog onSubmit={handleCreate} isSubmitting={isSubmitting} />}
        />
      )}
    </PageContainer>
  );
}
