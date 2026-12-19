'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, useReducedMotion } from 'motion/react';
import { useCallback, useState } from 'react';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';

import { ORBIT_DECK_FEATURES } from './orbit-deck-data';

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

/** Static gradient placeholder shown while the R3F chunk loads. */
function DeckPlaceholder() {
  return (
    <div aria-hidden='true' className='flex h-full w-full items-center justify-center'>
      <div className='orbit-fallback-orb' />
    </div>
  );
}

const OrbitDeck = dynamic(() => import('./orbit-deck'), {
  ssr: false,
  loading: () => <DeckPlaceholder />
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
      className='orbit-display text-balance text-[clamp(2.4rem,4.6vw,4.4rem)] leading-[0.98] font-semibold tracking-[-0.04em]'
    >
      {HEADLINE_LINES.map((line, lineIndex) => (
        <span key={lineIndex} className='block sm:whitespace-nowrap'>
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
  const router = useRouter();
  const [hovered, setHovered] = useState<number | null>(null);
  const [active, setActive] = useState(0);

  const reveal = (delay: number) => revealProps(delay, prefersReduced);

  const handleHover = useCallback((index: number | null) => setHovered(index), []);
  const handleSelect = useCallback((index: number) => setActive(index), []);
  const handleOpen = useCallback(
    (index: number) => {
      const feature = ORBIT_DECK_FEATURES[index];
      if (feature) router.push(feature.href);
    },
    [router]
  );

  const shownIndex = hovered ?? active;
  const shown = ORBIT_DECK_FEATURES[shownIndex];
  const isPreview = hovered !== null && hovered !== active;

  return (
    <section
      id='top'
      className='relative isolate flex min-h-svh items-center overflow-hidden pt-28 pb-16 sm:pt-32 lg:pt-28 lg:pb-16'
    >
      {/* Ambient Orbit backdrop: cyan/violet glow fields over the obsidian grid. */}
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-0 -z-20 overflow-hidden'
      >
        <div className='orbit-glow-cyan absolute top-[-18%] right-[-12%] h-[85vh] w-[85vh]' />
        <div className='orbit-glow-violet absolute bottom-[-25%] left-[-18%] h-[70vh] w-[70vh]' />
        <div className='orbit-grid absolute inset-0' />
      </div>

      <div className='relative z-10 mx-auto grid w-full max-w-7xl items-center gap-10 px-6 sm:px-8 lg:grid-cols-12 lg:gap-8'>
        <div className='lg:col-span-6 xl:col-span-6'>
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
        </div>

        <motion.div
          className='orbit-reveal flex flex-col gap-4 lg:col-span-6 xl:col-span-6'
          {...reveal(0.3)}
        >
          {/* Interactive Orbit Deck: drag to orbit, hover to preview, click to pin. */}
          <div className='relative w-full'>
            <div
              aria-hidden='true'
              className='relative h-[52svh] min-h-[320px] w-full lg:h-[min(54vh,540px)] lg:min-h-[400px]'
            >
              <OrbitDeck
                active={active}
                hovered={hovered}
                onHover={handleHover}
                onSelect={handleSelect}
                onOpen={handleOpen}
              />
            </div>
            <p
              aria-hidden='true'
              className='text-muted-foreground/80 mt-1 text-center text-[0.66rem] font-medium tracking-[0.2em] uppercase'
            >
              Drag to spin · hover a card · click to pin it
            </p>
          </div>

          <div className='glass glow-border orbit-card p-4 sm:p-5'>
            <div className='flex flex-wrap items-start justify-between gap-4'>
              <div className='flex min-w-0 items-start gap-3'>
                <span
                  aria-hidden='true'
                  className='mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full transition-shadow duration-300'
                  style={{
                    backgroundColor: shown.tone,
                    boxShadow: `0 0 18px ${shown.tone}`
                  }}
                />
                <div className='min-w-0'>
                  <p className='text-muted-foreground text-[0.62rem] font-semibold tracking-[0.22em] uppercase'>
                    {isPreview ? 'Previewing' : 'Pinned'}
                  </p>
                  <div aria-live='polite'>
                    <h2 className='orbit-display mt-1 text-lg font-semibold tracking-tight'>
                      {shown.name}
                    </h2>
                    <p className='text-muted-foreground mt-1 max-w-md text-sm leading-relaxed'>
                      {shown.blurb}
                    </p>
                  </div>
                </div>
              </div>

              <Link
                href={shown.href}
                className='orbit-pill focus-visible:outline-primary group inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/12 bg-white/5 px-4 py-2 text-xs font-semibold text-foreground transition-colors duration-200 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2'
              >
                Open {shown.name}
                <Icons.arrowRight className='h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5' />
              </Link>
            </div>

            <div className='mt-4 flex flex-wrap gap-2 border-t border-white/10 pt-4'>
              {ORBIT_DECK_FEATURES.map((feature, index) => {
                const isActive = index === active;
                const isHovered = index === hovered;

                return (
                  <button
                    key={feature.name}
                    type='button'
                    aria-pressed={isActive}
                    onClick={() => setActive(index)}
                    onMouseEnter={() => setHovered(index)}
                    onMouseLeave={() => setHovered((prev) => (prev === index ? null : prev))}
                    onFocus={() => setHovered(index)}
                    onBlur={() => setHovered((prev) => (prev === index ? null : prev))}
                    style={
                      isActive
                        ? {
                            borderColor: feature.tone,
                            boxShadow: `0 0 26px -12px ${feature.tone}`
                          }
                        : undefined
                    }
                    className={cn(
                      'orbit-pill focus-visible:outline-primary inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2',
                      isActive
                        ? 'bg-white/10 text-foreground'
                        : isHovered
                          ? 'border-white/15 bg-white/8 text-foreground'
                          : 'text-muted-foreground border-white/10 bg-white/4 hover:bg-white/8 hover:text-foreground'
                    )}
                  >
                    <span
                      aria-hidden='true'
                      className='h-1.5 w-1.5 rounded-full'
                      style={{ backgroundColor: feature.tone }}
                    />
                    {feature.name}
                  </button>
                );
              })}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
