'use client';

import { useEffect, useRef, useState } from 'react';
import type { ComponentType } from 'react';
import { Icons, type Icon } from '@/components/icons';
import { cn } from '@/lib/utils';

interface StoryPanel {
  id: string;
  index: string;
  label: string;
  icon: Icon;
  title: string;
  copy: string;
  points: string[];
  visual: ComponentType;
}

function PlanVisual() {
  const columns = [
    {
      name: 'Backlog',
      dot: 'bg-muted-foreground/60',
      tasks: [
        { title: 'Pick thesis topic', meta: 'Week 2' },
        { title: 'Reading list', meta: 'Research' }
      ]
    },
    {
      name: 'In progress',
      dot: 'bg-primary',
      tasks: [
        { title: 'Literature review', meta: 'Mai · Fri' },
        { title: 'Survey draft', meta: 'Due soon' }
      ]
    },
    {
      name: 'Done',
      dot: 'bg-accent',
      tasks: [{ title: 'Team charter', meta: 'Shipped' }]
    }
  ];

  return (
    <div aria-hidden='true' className='relative'>
      <div className='orbit-glow-cyan absolute -inset-10 -z-10 rounded-full blur-2xl' />
      <div className='glass glow-border orbit-card relative p-4 sm:p-5'>
        <div className='flex items-center justify-between gap-3 pb-4'>
          <div className='flex items-center gap-2 text-xs font-semibold text-foreground sm:text-sm'>
            <Icons.kanban className='text-primary h-4 w-4' />
            Thesis squad · Board
          </div>
          <span className='glass orbit-pill text-muted-foreground px-2.5 py-1 text-[0.6rem] font-medium tracking-[0.18em] uppercase'>
            Sprint 3
          </span>
        </div>

        <div className='grid grid-cols-3 gap-2 sm:gap-3'>
          {columns.map((column) => (
            <div
              key={column.name}
              className='rounded-2xl border border-white/5 bg-white/[0.03] p-2 sm:p-2.5'
            >
              <div className='text-muted-foreground flex items-center gap-1.5 pb-2 text-[0.58rem] font-semibold tracking-[0.14em] uppercase sm:text-[0.65rem]'>
                <span className={cn('h-1.5 w-1.5 rounded-full', column.dot)} />
                {column.name}
              </div>
              <div className='space-y-1.5 sm:space-y-2'>
                {column.tasks.map((task) => (
                  <div
                    key={task.title}
                    className='bg-card/80 rounded-xl border border-white/10 p-2 shadow-sm sm:p-2.5'
                  >
                    <p className='text-[0.66rem] leading-snug font-medium text-foreground sm:text-xs'>
                      {task.title}
                    </p>
                    <p className='text-muted-foreground mt-1.5 flex items-center gap-1 text-[0.56rem] sm:text-[0.65rem]'>
                      <Icons.clock className='text-primary/80 h-3 w-3' />
                      {task.meta}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className='border-primary/15 bg-primary/5 text-primary/90 mt-3 flex items-center justify-between rounded-2xl border px-3 py-2 text-[0.64rem] sm:text-xs'>
          <span className='flex items-center gap-1.5'>
            <Icons.calendar className='h-3.5 w-3.5' />
            Next deadline · Thesis draft
          </span>
          <span className='font-semibold'>Fri · 23:59</span>
        </div>
      </div>

      <div className='bg-card/95 absolute -top-4 -right-3 hidden items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-[0.65rem] font-medium text-foreground shadow-lg sm:flex'>
        <span className='bg-primary h-1.5 w-1.5 rounded-full shadow-[0_0_10px_2px_rgba(27,229,238,0.8)]' />
        3 moved to Done
      </div>
    </div>
  );
}

function TalkVisual() {
  return (
    <div aria-hidden='true' className='relative'>
      <div className='orbit-glow-violet absolute -inset-10 -z-10 rounded-full blur-2xl' />
      <div className='glass glow-border orbit-card relative p-4 sm:p-5'>
        <div className='flex items-center justify-between gap-3 border-b border-white/10 pb-3'>
          <div className='flex items-center gap-2 text-xs font-semibold sm:text-sm'>
            <span className='bg-primary/15 text-primary flex h-7 w-7 items-center justify-center rounded-full'>
              <Icons.chat className='h-3.5 w-3.5' />
            </span>
            <span># thesis-squad</span>
            <span className='ml-1 flex -space-x-1.5'>
              <span className='bg-primary/80 border-card h-4 w-4 rounded-full border' />
              <span className='bg-accent/80 border-card h-4 w-4 rounded-full border' />
              <span className='bg-chart-3/80 border-card h-4 w-4 rounded-full border' />
            </span>
          </div>
          <span className='text-muted-foreground text-[0.58rem] font-medium tracking-[0.18em] uppercase'>
            4 online
          </span>
        </div>

        <div className='mt-3 space-y-3'>
          <div className='flex items-start gap-2.5'>
            <span className='bg-accent/20 text-accent mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[0.6rem] font-bold'>
              M
            </span>
            <div>
              <p className='text-muted-foreground text-[0.58rem]'>Mai · 10:24</p>
              <div className='mt-1 max-w-[15rem] rounded-2xl rounded-tl-sm border border-white/10 bg-white/[0.04] px-3 py-2 text-[0.66rem] leading-relaxed text-foreground sm:text-xs'>
                Pushed the outline — can someone take section 3?
              </div>
              <div className='mt-1 flex gap-1'>
                <span className='text-muted-foreground rounded-full border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[0.56rem]'>
                  👍 2
                </span>
              </div>
            </div>
          </div>

          <div className='flex flex-row-reverse items-start gap-2.5'>
            <span className='bg-primary/20 text-primary mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[0.6rem] font-bold'>
              Y
            </span>
            <div className='text-right'>
              <p className='text-muted-foreground text-[0.58rem]'>You · 10:25</p>
              <div className='border-primary/25 bg-primary/15 mt-1 inline-block max-w-[15rem] rounded-2xl rounded-tr-sm border px-3 py-2 text-left text-[0.66rem] leading-relaxed text-foreground sm:text-xs'>
                On it. Draft by Thursday?
              </div>
            </div>
          </div>
        </div>

        <div className='mt-4 flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-2'>
          <Icons.paperclip className='text-muted-foreground h-3.5 w-3.5' />
          <span className='text-muted-foreground flex-1 text-[0.64rem]'>Message #thesis-squad</span>
          <span className='bg-primary text-primary-foreground flex h-6 w-6 items-center justify-center rounded-full'>
            <Icons.send className='h-3 w-3' />
          </span>
        </div>
      </div>

      <div className='bg-card/95 absolute -bottom-4 -left-3 hidden items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-[0.65rem] font-medium text-foreground shadow-lg sm:flex'>
        <span className='bg-chart-3 h-1.5 w-1.5 rounded-full' />
        Reply in thread
      </div>
    </div>
  );
}

function RememberVisual() {
  return (
    <div aria-hidden='true' className='relative'>
      <div className='orbit-glow-cyan absolute -inset-10 -z-10 rounded-full blur-2xl' />
      <div className='glass glow-border orbit-card relative p-4 sm:p-5'>
        <div className='flex items-center justify-between gap-3'>
          <p className='text-muted-foreground flex items-center gap-1.5 text-[0.6rem] tracking-[0.14em] uppercase sm:text-xs'>
            <Icons.wiki className='text-accent h-3.5 w-3.5' />
            Wiki / Thesis / Literature review
          </p>
          <span className='border-accent/25 bg-accent/10 text-accent rounded-full border px-2.5 py-1 text-[0.56rem] font-medium tracking-[0.16em] uppercase'>
            Edited 2h ago
          </span>
        </div>

        <h4 className='orbit-display mt-3 text-lg font-semibold text-foreground sm:text-xl'>
          Literature review
        </h4>

        <div className='mt-3 space-y-2'>
          <div className='h-2 w-full rounded-full bg-white/10' />
          <div className='h-2 w-[92%] rounded-full bg-white/[0.07]' />
          <div className='h-2 w-[78%] rounded-full bg-white/[0.05]' />
        </div>

        <div className='border-accent/20 bg-accent/10 mt-4 rounded-2xl border p-3'>
          <p className='text-accent flex items-center gap-1.5 text-[0.6rem] font-semibold tracking-[0.16em] uppercase'>
            <Icons.sparkles className='h-3.5 w-3.5' /> Key insight
          </p>
          <p className='mt-1.5 text-[0.66rem] leading-relaxed text-foreground/85 sm:text-xs'>
            Three studies agree on the retention effect — cite them in section 2.
          </p>
        </div>

        <div className='mt-4 grid grid-cols-2 gap-2'>
          <div className='flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-2'>
            <Icons.fileTypePdf className='text-destructive h-4 w-4' />
            <div className='min-w-0'>
              <p className='truncate text-[0.62rem] font-medium text-foreground sm:text-[0.68rem]'>
                sources.pdf
              </p>
              <p className='text-muted-foreground text-[0.55rem]'>2.4 MB</p>
            </div>
          </div>
          <div className='flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-2'>
            <Icons.fileTypeDoc className='text-primary h-4 w-4' />
            <div className='min-w-0'>
              <p className='truncate text-[0.62rem] font-medium text-foreground sm:text-[0.68rem]'>
                outline-v2.docx
              </p>
              <p className='text-muted-foreground text-[0.55rem]'>38 KB</p>
            </div>
          </div>
        </div>
      </div>

      <div className='bg-card/95 absolute -right-3 -bottom-4 hidden items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-[0.65rem] font-medium text-foreground shadow-lg sm:flex'>
        <Icons.badgeCheck className='text-accent h-3.5 w-3.5' />
        Linked to 3 tasks
      </div>
    </div>
  );
}

const PANELS: StoryPanel[] = [
  {
    id: 'plan',
    index: '01',
    label: 'Plan',
    icon: Icons.kanban,
    title: 'Turn a messy brief into a plan everyone can see.',
    copy: 'Break the project into cards, give each one an owner, and drag it across the board as it moves. Deadlines sit right on the work, so nothing waits until the night before.',
    points: [
      'Kanban board with owners and labels',
      'Deadlines attached to every deliverable',
      'One glance tells you what is next'
    ],
    visual: PlanVisual
  },
  {
    id: 'talk',
    index: '02',
    label: 'Talk',
    icon: Icons.chat,
    title: 'Keep the conversation next to the work.',
    copy: 'Channels, direct messages and threads live beside the task, the note and the file they are about. No screenshots pasted between three different apps.',
    points: [
      'Channels, DMs and threaded replies',
      'Presence dots for who is online',
      'Files and decisions shared inline'
    ],
    visual: TalkVisual
  },
  {
    id: 'remember',
    index: '03',
    label: 'Remember',
    icon: Icons.wiki,
    title: 'Build a shared memory your team can search.',
    copy: 'Wiki notes hold the outline, the research and the decisions. Files stay attached, deadlines stay linked, and next semester knows where everything lives.',
    points: [
      'Wiki pages with a clear page tree',
      'PDFs, docs and slides in one library',
      'Deadlines linked back to notes and tasks'
    ],
    visual: RememberVisual
  }
];

export default function ScrollStory() {
  const stageRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const [enhanced, setEnhanced] = useState(false);

  // Upgrade to the pinned, scrubbed story only on wide screens with motion
  // allowed. Reduced motion and small screens keep the plain stacked panels.
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const query = window.matchMedia(
      '(min-width: 768px) and (prefers-reduced-motion: no-preference)'
    );
    if (query.matches) setEnhanced(true);
  }, []);

  useEffect(() => {
    if (!enhanced) return;
    const scope = stageRef.current;
    if (!scope) return;

    let cancelled = false;
    let ctx: { revert: () => void } | undefined;

    void (async () => {
      try {
        const [{ gsap }, { ScrollTrigger }] = await Promise.all([
          import('gsap'),
          import('gsap/ScrollTrigger')
        ]);
        if (cancelled) return;

        gsap.registerPlugin(ScrollTrigger);

        ctx = gsap.context(() => {
          const root = stageRef.current;
          if (!root) return;

          const panels = Array.from(root.querySelectorAll<HTMLElement>('[data-story-panel]'));
          if (panels.length === 0) return;

          panels.forEach((panel, index) => {
            const inner = panel.querySelector<HTMLElement>('[data-story-inner]');
            gsap.set(panel, { autoAlpha: index === 0 ? 1 : 0, y: index === 0 ? 0 : 80 });
            if (inner) gsap.set(inner, { y: 0 });
          });

          const timeline = gsap.timeline({
            defaults: { ease: 'none' },
            scrollTrigger: {
              trigger: root,
              start: 'top top',
              end: '+=280%',
              scrub: 0.6,
              pin: true,
              anticipatePin: 1,
              invalidateOnRefresh: true
            }
          });

          panels.forEach((panel, index) => {
            const inner = panel.querySelector<HTMLElement>('[data-story-inner]');

            // Parallax: each panel's body drifts up as its segment scrubs.
            if (inner) {
              timeline.fromTo(inner, { y: 72 }, { y: -72, duration: 0.95, ease: 'none' }, index);
            }
            if (index > 0) {
              timeline.to(
                panel,
                { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power2.out' },
                index - 0.25
              );
            }
            if (index < panels.length - 1) {
              timeline.to(
                panel,
                { autoAlpha: 0, y: -72, duration: 0.35, ease: 'power2.in' },
                index + 0.75
              );
            }
          });

          const progress = progressRef.current;
          if (progress) {
            timeline.fromTo(
              progress,
              { scaleX: 0 },
              { scaleX: 1, duration: panels.length, ease: 'none' },
              0
            );
          }
        }, scope);

        ScrollTrigger.refresh();

        if (document.fonts?.ready) {
          void document.fonts.ready.then(() => {
            if (!cancelled) ScrollTrigger.refresh();
          });
        }
      } catch {
        // If the GSAP chunk fails to load, keep the accessible stacked layout.
        if (!cancelled) setEnhanced(false);
      }
    })();

    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, [enhanced]);

  return (
    <section id='workflow' className='relative scroll-mt-24'>
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-0 -z-10 overflow-hidden'
      >
        <div className='orbit-glow-violet absolute top-[18%] left-[-20%] h-[70vh] w-[70vh]' />
        <div className='orbit-glow-cyan absolute right-[-18%] bottom-[8%] h-[65vh] w-[65vh]' />
      </div>

      <div
        ref={stageRef}
        className={cn(
          'relative',
          enhanced ? 'flex h-svh flex-col overflow-hidden' : 'py-24 sm:py-28'
        )}
      >
        <div
          className={cn(
            'relative z-10 mx-auto w-full max-w-7xl px-6 sm:px-8',
            enhanced && 'pt-24 sm:pt-28'
          )}
        >
          <div className='flex flex-wrap items-end justify-between gap-4'>
            <div className='max-w-3xl'>
              <p className='text-primary text-[0.68rem] font-semibold tracking-[0.26em] uppercase'>
                How it works
              </p>
              <h2 className='orbit-display mt-3 text-3xl leading-[1.04] font-semibold tracking-tight sm:text-4xl lg:text-[2.75rem]'>
                Plan it. Talk it through. Remember it.
              </h2>
            </div>
            <p className='text-muted-foreground hidden max-w-xs text-sm leading-relaxed md:block'>
              Three moves that keep a study team in sync from the first brief to the final
              submission.
            </p>
          </div>
        </div>

        <div
          className={cn(
            enhanced ? 'relative min-h-0 flex-1' : 'mt-14 flex flex-col gap-24 pb-8 md:gap-28'
          )}
        >
          {PANELS.map((panel, index) => {
            const Visual = panel.visual;
            const PanelIcon = panel.icon;

            return (
              <article
                key={panel.id}
                data-story-panel=''
                style={enhanced && index > 0 ? { opacity: 0, visibility: 'hidden' } : undefined}
                className={cn(
                  enhanced
                    ? 'absolute inset-0 flex items-center px-6 sm:px-8'
                    : 'relative mx-auto w-full max-w-7xl px-6 sm:px-8'
                )}
              >
                <div
                  data-story-inner=''
                  className='mx-auto grid w-full max-w-7xl items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16'
                >
                  <div>
                    <div className='flex items-center gap-3'>
                      <span className='glass orbit-pill text-primary inline-flex items-center gap-2 px-3 py-1 text-[0.64rem] font-semibold tracking-[0.2em] uppercase'>
                        <PanelIcon className='h-3.5 w-3.5' />
                        {panel.label}
                      </span>
                      <span className='text-muted-foreground text-[0.64rem] font-medium tracking-[0.28em] uppercase'>
                        {panel.index} / 03
                      </span>
                    </div>

                    <h3 className='orbit-display mt-5 text-3xl leading-[1.04] font-semibold tracking-tight sm:text-4xl lg:text-[2.9rem]'>
                      {panel.title}
                    </h3>
                    <p className='text-muted-foreground mt-4 max-w-lg text-sm leading-relaxed sm:text-base'>
                      {panel.copy}
                    </p>

                    <ul className='mt-6 space-y-2.5'>
                      {panel.points.map((point) => (
                        <li
                          key={point}
                          className='flex items-center gap-2.5 text-xs text-foreground/85 sm:text-sm'
                        >
                          <span className='bg-primary/15 text-primary flex h-5 w-5 shrink-0 items-center justify-center rounded-full'>
                            <Icons.check className='h-3 w-3' />
                          </span>
                          {point}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className='relative'>
                    <Visual />
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {enhanced && (
          <div className='pointer-events-none absolute inset-x-0 bottom-6 z-10 mx-auto flex w-full max-w-7xl items-center gap-4 px-6 sm:px-8'>
            <span className='text-muted-foreground text-[0.62rem] font-medium tracking-[0.28em] uppercase'>
              01
            </span>
            <div className='h-px flex-1 overflow-hidden bg-white/10'>
              <div
                ref={progressRef}
                className='from-primary to-accent h-full w-full origin-left scale-x-0 bg-linear-to-r'
              />
            </div>
            <span className='text-muted-foreground text-[0.62rem] font-medium tracking-[0.28em] uppercase'>
              03
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
