'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { useQueries, useQuery } from '@tanstack/react-query';
import { Bar, BarChart, Cell, Pie, PieChart, XAxis, YAxis } from 'recharts';
import { AnimatePresence, motion, type Variants } from 'motion/react';
import PageContainer from '@/components/layout/page-container';
import { CountUp } from '@/components/orbit/count-up';
import TiltCard from '@/components/orbit/tilt-card';
import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Skeleton } from '@/components/ui/skeleton';
import { projectsQueryOptions } from '@/features/projects/queries';
import { tasksQueryOptions } from '@/features/kanban/api/queries';
import { notificationsQueryOptions } from '@/features/notifications/api/queries';
import { activityQueryOptions } from '@/features/activity/api/queries';
import { useWorkspace } from '@/features/workspace/hooks/use-workspace';
import { useWorkspaceMembers } from '@/features/workspace/hooks/use-workspace-members';
import type { TaskStatus } from '@/features/kanban/api/types';

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

const STATUS_LABELS: Record<TaskStatus, string> = {
  backlog: 'Backlog',
  todo: 'To do',
  doing: 'Doing',
  done: 'Done'
};

const STATUS_COLORS: Record<TaskStatus, string> = {
  backlog: 'var(--chart-3)',
  todo: 'var(--chart-1)',
  doing: 'var(--chart-2)',
  done: 'var(--chart-4)'
};

const PRIORITY_COLORS: Record<string, string> = {
  urgent: 'var(--chart-5)',
  high: 'var(--chart-3)',
  medium: 'var(--chart-2)',
  low: 'var(--chart-4)'
};

const staggerContainer: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.07, delayChildren: 0.03 }
  }
};

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: EASE }
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: { duration: 0.2, ease: 'easeIn' }
  }
};

const gridVariants: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.08, delayChildren: 0.02 }
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: { duration: 0.2, ease: 'easeIn' }
  }
};

export default function OverviewDashboard() {
  const workspace = useWorkspace();
  const projectsQuery = useQuery(projectsQueryOptions());
  const projects = projectsQuery.data ?? [];

  const taskQueries = useQueries({
    queries: projects.map((p) => tasksQueryOptions(p.id))
  });
  const tasksLoading = taskQueries.some((q) => q.isLoading);
  const tasks = useMemo(() => taskQueries.flatMap((q) => q.data ?? []), [taskQueries]);

  const notificationsQuery = useQuery(notificationsQueryOptions());
  const notifications = notificationsQuery.data ?? [];
  const unreadCount = notifications.filter((n) => n.status === 'unread').length;

  const { members, isLoading: membersLoading } = useWorkspaceMembers();

  const isLoading = projectsQuery.isLoading || tasksLoading;
  const openTasks = tasks.filter((t) => t.status !== 'done');
  const doneTasks = tasks.filter((t) => t.status === 'done');
  const completionPct = tasks.length > 0 ? Math.round((doneTasks.length / tasks.length) * 100) : 0;

  const statusData = (Object.keys(STATUS_LABELS) as TaskStatus[]).map((s) => ({
    status: STATUS_LABELS[s],
    count: tasks.filter((t) => t.status === s).length,
    fill: STATUS_COLORS[s]
  }));

  const priorityData = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const t of openTasks) counts[t.priority] = (counts[t.priority] ?? 0) + 1;
    return Object.entries(counts).map(([priority, count]) => ({
      priority,
      count,
      fill: PRIORITY_COLORS[priority] ?? 'var(--chart-1)'
    }));
  }, [openTasks]);

  const activityQuery = useQuery(activityQueryOptions());
  const activity = (activityQuery.data ?? []).slice(0, 8);

  return (
    <PageContainer>
      <motion.div
        variants={staggerContainer}
        initial='hidden'
        animate='show'
        className='flex flex-1 flex-col gap-4'
      >
        <motion.div
          variants={cardVariants}
          className='orbit-reveal flex items-center justify-between gap-3'
        >
          <h1 className='orbit-display text-2xl font-semibold tracking-tight sm:text-[1.75rem]'>
            {workspace.data?.name ? `${workspace.data.name} overview` : 'Overview'}
          </h1>
          <Badge variant='outline' className='border-primary/30 bg-primary/5 text-primary gap-1'>
            <Icons.circleCheck className='size-3.5' />
            {completionPct}% complete
          </Badge>
        </motion.div>

        <motion.div
          variants={staggerContainer}
          className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'
        >
          <motion.div variants={cardVariants} className='orbit-reveal h-full'>
            <StatCard
              label='Open tasks'
              value={openTasks.length}
              icon={<Icons.forms className='size-4' />}
              loading={isLoading}
            />
          </motion.div>
          <motion.div variants={cardVariants} className='orbit-reveal h-full'>
            <StatCard
              label='Completed'
              value={doneTasks.length}
              icon={<Icons.circleCheck className='size-4' />}
              loading={isLoading}
            />
          </motion.div>
          <motion.div variants={cardVariants} className='orbit-reveal h-full'>
            <StatCard
              label='Unread notifications'
              value={unreadCount}
              icon={<Icons.notification className='size-4' />}
              loading={notificationsQuery.isLoading}
            />
          </motion.div>
          <motion.div variants={cardVariants} className='orbit-reveal h-full'>
            <StatCard
              label='Team members'
              value={members.length}
              icon={<Icons.teams className='size-4' />}
              loading={membersLoading}
            />
          </motion.div>
        </motion.div>

        <AnimatePresence mode='wait'>
          {projects.length === 0 && !projectsQuery.isLoading ? (
            <motion.div
              key='empty'
              layout
              variants={cardVariants}
              initial='hidden'
              animate='show'
              exit='exit'
              className='orbit-reveal'
            >
              <Card className='orbit-panel glow-border border-dashed'>
                <CardHeader>
                  <CardTitle className='orbit-display text-base font-semibold'>
                    No projects yet
                  </CardTitle>
                  <CardDescription>
                    Create a project on the kanban board to start tracking team tasks.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Link
                    href='/dashboard/kanban'
                    className='text-primary text-sm font-medium hover:underline'
                  >
                    Go to kanban
                  </Link>
                </CardContent>
              </Card>
            </motion.div>
          ) : (
            <motion.div
              key='charts'
              layout
              variants={gridVariants}
              initial='hidden'
              animate='show'
              exit='exit'
              className='orbit-reveal grid grid-cols-1 gap-4 lg:grid-cols-7'
            >
              <motion.div variants={cardVariants} className='orbit-reveal lg:col-span-4'>
                <Card className='orbit-panel glow-border h-full'>
                  <CardHeader>
                    <CardTitle className='orbit-display text-base font-semibold'>
                      Tasks by status
                    </CardTitle>
                    <CardDescription>Across all projects in this workspace</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ChartContainer
                      config={{ count: { label: 'Tasks', color: 'var(--chart-1)' } }}
                      className='h-[250px] w-full'
                    >
                      <BarChart data={statusData} accessibilityLayer>
                        <XAxis dataKey='status' tickLine={false} axisLine={false} />
                        <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={28} />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Bar
                          dataKey='count'
                          fill='var(--chart-1)'
                          radius={[6, 6, 0, 0]}
                          isAnimationActive='auto'
                          animationBegin={80}
                          animationDuration={900}
                          animationEasing='ease-out'
                        >
                          {statusData.map((entry) => (
                            <Cell key={entry.status} fill={entry.fill} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ChartContainer>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div variants={cardVariants} className='orbit-reveal lg:col-span-3'>
                <Card className='orbit-panel glow-border h-full'>
                  <CardHeader>
                    <CardTitle className='orbit-display text-base font-semibold'>
                      Open tasks by priority
                    </CardTitle>
                    <CardDescription>What needs attention first</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {priorityData.length === 0 ? (
                      <p className='text-muted-foreground py-16 text-center text-sm'>
                        No open tasks. Nothing on fire.
                      </p>
                    ) : (
                      <ChartContainer
                        config={{ count: { label: 'Tasks' } }}
                        className='mx-auto h-[250px] w-full'
                      >
                        <PieChart>
                          <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                          <Pie
                            data={priorityData}
                            dataKey='count'
                            nameKey='priority'
                            innerRadius={55}
                            outerRadius={90}
                            strokeWidth={2}
                            isAnimationActive='auto'
                            animationBegin={240}
                            animationDuration={1000}
                            animationEasing='ease-out'
                          >
                            {priorityData.map((d) => (
                              <Cell key={d.priority} fill={d.fill} />
                            ))}
                          </Pie>
                        </PieChart>
                      </ChartContainer>
                    )}
                    {priorityData.length > 0 && (
                      <div className='mt-2 flex flex-wrap justify-center gap-3'>
                        {priorityData.map((d) => (
                          <span
                            key={d.priority}
                            className='text-muted-foreground flex items-center gap-1.5 text-xs capitalize'
                          >
                            <span
                              className='size-2.5 rounded-sm'
                              style={{ backgroundColor: d.fill }}
                            />
                            {d.priority} ({d.count})
                          </span>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div variants={cardVariants} className='orbit-reveal lg:col-span-7'>
                <Card className='orbit-panel glow-border h-full'>
                  <CardHeader>
                    <CardTitle className='orbit-display text-base font-semibold'>
                      Recent activity
                    </CardTitle>
                    <CardDescription>What the team has been up to</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {activityQuery.isError ? (
                      <p className='text-muted-foreground py-8 text-center text-sm'>
                        Couldn&apos;t load activity. The feed is unavailable right now — this is not
                        the same as an empty one.
                      </p>
                    ) : activity.length === 0 ? (
                      <p className='text-muted-foreground py-8 text-center text-sm'>
                        No activity yet. Create a task, event or page to get things moving.
                      </p>
                    ) : (
                      <ul className='divide-border divide-y'>
                        {activity.map((a) => (
                          <li
                            key={a.id}
                            className='flex items-start gap-3 py-3 first:pt-0 last:pb-0'
                          >
                            <span className='bg-primary mt-1.5 size-2 shrink-0 rounded-full' />
                            <div className='min-w-0 flex-1'>
                              <p className='truncate text-sm font-medium'>
                                <span className='font-semibold'>{a.actor_name}</span> {a.verb}{' '}
                                {a.target_label ? (
                                  <span className='text-foreground'>{a.target_label}</span>
                                ) : (
                                  a.target_type
                                )}
                              </p>
                            </div>
                            <time className='text-muted-foreground shrink-0 text-xs'>
                              {new Date(a.created_at).toLocaleDateString()}
                            </time>
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </PageContainer>
  );
}

function StatCard({
  label,
  value,
  icon,
  loading
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  loading: boolean;
}) {
  return (
    <TiltCard>
      <Card className='orbit-panel glow-border h-full'>
        <CardHeader>
          <CardDescription className='flex items-center gap-2 text-xs font-medium tracking-wide uppercase'>
            <span className='bg-primary/10 text-primary ring-primary/20 flex size-7 shrink-0 items-center justify-center rounded-lg ring-1'>
              {icon}
            </span>
            {label}
          </CardDescription>
          <AnimatePresence mode='wait' initial={false}>
            {loading ? (
              <motion.div
                key='skeleton'
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
              >
                <Skeleton className='h-8 w-16' />
              </motion.div>
            ) : (
              <motion.div
                key='value'
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
              >
                <CardTitle className='orbit-display text-3xl font-semibold tabular-nums'>
                  <CountUp value={value} />
                </CardTitle>
              </motion.div>
            )}
          </AnimatePresence>
        </CardHeader>
      </Card>
    </TiltCard>
  );
}
