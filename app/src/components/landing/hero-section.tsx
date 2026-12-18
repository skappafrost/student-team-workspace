'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { motion, useReducedMotion } from 'motion/react';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

const HEADLINE_LINES: { text: string; accent: boolean }[][] = [
  [
    { text: 'Your', accent: false },
    { text: 'study', accent: false },
    { text: 'team,', accent: false }
  ],
  [
    { text: 'in', accent: false },
    { text: 'one', accent: true },
    { text: 'orbit.', accent: true }
  ]
];

const HIGHLIGHTS = ['Chat', 'Kanban', 'Wiki', 'Files', 'Deadlines'];

/**
 * Static CSS-gradient orb: shown while the R3F chunk loads and used instead
 * of the WebGL canvas when prefers-reduced-motion is set.
 */
function OrbFallback() {
  return (
    <div aria-hidden='true' className='flex h-full w-full items-center justify-center'>
      <div className='orbit-fallback-orb' />
    </div>
  );
}

const OrbitalCore = dynamic(() => import('./orbital-core'), {
  ssr: false,
  loading: () => <OrbFallback />
});

function revealProps(delay: number, reduce: boolean) {
  return {
    initial: { opacity: 0, y: 18, filter: 'blur(6px)' },
    animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
    transition: reduce ? { duration: 0 } : { duration: 0.65, ease: EASE_OUT_EXPO, delay }
  };
}

function HeroHeadline({ reduce }: { reduce: boolean }) {
  let wordIndex = 0;

  return (
    <h1
      aria-label='Your study team, in one orbit.'
      className='orbit-display text-balance text-[clamp(2.75rem,7.4vw,5.4rem)] leading-[0.98] font-semibold tracking-[-0.04em]'
    >
      {HEADLINE_LINES.map((line, lineIndex) => (
        <span key={lineIndex} className='block'>
          {line.map((word) => {
            const index = wordIndex;
            wordIndex += 1;
            const wordClass = cn(
              'inline-block',
              word.accent &&
                'from-primary via-[#8be9f2] to-accent bg-linear-to-r bg-clip-text pb-[0.08em] text-transparent'
            );

            return (
              <span
                key={word.text}
                className='mr-[0.24em] inline-block overflow-hidden pb-[0.1em] align-bottom last:mr-0'
              >
                <motion.span
                  data-kinetic-word=''
                  className={wordClass}
                  initial={{ y: '112%', opacity: 0, filter: 'blur(10px)' }}
                  animate={{ y: '0%', opacity: 1, filter: 'blur(0px)' }}
                  transition={
                    reduce
                      ? { duration: 0 }
                      : { duration: 0.7, ease: EASE_OUT_EXPO, delay: 0.12 + index * 0.075 }
                  }
                >
                  {word.text}
                </motion.span>
              </span>
            );
          })}
        </span>
      ))}
    </h1>
  );
}

export default function HeroSection() {
  const prefersReduced = useReducedMotion() === true;
  const reveal = (delay: number) => revealProps(delay, prefersReduced);

  return (
    <section
      id='top'
      className='relative isolate flex min-h-svh items-center overflow-hidden pt-32 pb-24 sm:pt-36 lg:pb-28'
    >
      {/* Ambient backdrop: cyan/violet glow behind the obsidian canvas. */}
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-0 -z-20 overflow-hidden'
      >
        <div className='orbit-glow-cyan absolute top-[-18%] right-[-12%] h-[85vh] w-[85vh]' />
        <div className='orbit-glow-violet absolute bottom-[-25%] left-[-18%] h-[70vh] w-[70vh]' />
        <div className='orbit-grid absolute inset-0' />
      </div>

      {/* 3D Orbital Core (desktop: right stage, mobile: behind the copy). */}
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-0 -z-10 opacity-60 lg:top-1/2 lg:right-[-4%] lg:bottom-auto lg:left-auto lg:h-[min(92vh,840px)] lg:w-[min(56vw,840px)] lg:-translate-y-1/2 lg:opacity-100'
      >
        {prefersReduced ? <OrbFallback /> : <OrbitalCore />}
      </div>

      {/* Mobile legibility veil over the orb. */}
      <div
        aria-hidden='true'
        className='from-background/80 via-background/55 to-background pointer-events-none absolute inset-0 -z-10 bg-linear-to-b lg:hidden'
      />

      <div className='relative z-10 mx-auto w-full max-w-7xl px-6 sm:px-8'>
        <div className='max-w-2xl lg:max-w-[44rem]'>
          <motion.div
            className='glass orbit-pill orbit-reveal inline-flex items-center gap-2.5 px-4 py-1.5 text-xs font-medium tracking-[0.01em] text-foreground/85'
            {...reveal(0)}
          >
            <span className='relative flex h-2 w-2'>
              <span className='bg-primary motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full opacity-60' />
              <span className='bg-primary relative inline-flex h-2 w-2 rounded-full' />
            </span>
            The study-team workspace, reimagined
          </motion.div>

          <div className='orbit-kinetic mt-6'>
            <HeroHeadline reduce={prefersReduced} />
          </div>

          <motion.p
            className='orbit-reveal text-muted-foreground mt-6 max-w-xl text-base leading-relaxed sm:text-lg'
            {...reveal(0.55)}
          >
            Bring your group chat, kanban tasks, wiki notes, files and deadlines into one shared
            workspace — so your team ships the project on time, together.
          </motion.p>

          <motion.div
            className='orbit-reveal mt-9 flex flex-col gap-3 sm:flex-row sm:items-center'
            {...reveal(0.68)}
          >
            <Link
              href='/auth/sign-in'
              className='bg-primary text-primary-foreground shadow-[0_0_36px_-10px_var(--primary)] hover:shadow-[0_0_48px_-8px_var(--primary)] focus-visible:outline-primary group inline-flex h-12 items-center justify-center gap-2 rounded-full px-7 text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2'
            >
              Sign In
              <Icons.arrowRight className='h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5' />
            </Link>
            <Link
              href='/auth/sign-up'
              className='glass glow-border orbit-pill text-foreground focus-visible:outline-primary inline-flex h-12 items-center justify-center px-7 text-sm font-semibold transition-colors duration-200 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2'
            >
              Create Account
            </Link>
          </motion.div>

          <motion.div
            className='orbit-reveal text-muted-foreground/80 mt-10 flex flex-wrap items-center gap-x-4 gap-y-2 text-[0.68rem] font-medium tracking-[0.2em] uppercase'
            {...reveal(0.8)}
          >
            {HIGHLIGHTS.map((item, index) => (
              <span key={item} className='flex items-center gap-4'>
                {index > 0 && (
                  <span aria-hidden='true' className='bg-primary/60 h-1 w-1 rounded-full' />
                )}
                {item}
              </span>
            ))}
          </motion.div>
        </div>
      </div>

      <div className='absolute inset-x-0 bottom-6 z-10 hidden justify-center sm:flex'>
        <a
          href='#features'
          className='text-muted-foreground hover:text-foreground group flex flex-col items-center gap-2 text-[0.62rem] font-medium tracking-[0.28em] uppercase transition-colors'
        >
          Scroll
          <span className='flex h-8 w-5 items-start justify-center rounded-full border border-white/15 p-1'>
            <motion.span
              aria-hidden='true'
              className='bg-primary h-1.5 w-1 rounded-full'
              animate={prefersReduced ? undefined : { y: [0, 10, 0], opacity: [1, 0.35, 1] }}
              transition={
                prefersReduced ? undefined : { duration: 1.8, repeat: Infinity, ease: 'easeInOut' }
              }
            />
          </span>
        </a>
      </div>
    </section>
  );
}
