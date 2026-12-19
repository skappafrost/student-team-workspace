'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'motion/react';
import TeamspaceCard from './teamspace-card';

const EYEBROW = 'Student team workspace';
const HEADLINE_LABEL = 'Your whole study team, one shared workspace';
const HEADLINE_LINES = ['Your whole', 'study team,', 'one shared', 'workspace'];
const CTA = { label: 'Sign up', href: '/auth/sign-up' };

const HERO_PERKS = [
  { title: 'Team chat', copy: 'Channels, DMs and threads beside the work' },
  { title: 'Kanban boards', copy: 'Drag tasks from backlog to done' },
  { title: 'Wiki notes', copy: 'Shared outlines and lecture notes' },
  { title: 'Deadlines', copy: 'Every due date on one calendar' }
];

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

function revealProps(delay: number, reduce: boolean) {
  return {
    initial: { opacity: 0, y: 16 },
    animate: { opacity: 1, y: 0 },
    transition: reduce ? { duration: 0 } : { duration: 0.6, ease: EASE_OUT_EXPO, delay }
  };
}

export default function HeroSection() {
  const prefersReduced = useReducedMotion() === true;

  return (
    <section
      id='top'
      className='wealth-hero relative isolate overflow-hidden bg-[#1b1b1b] text-[#fdfdfd]'
    >
      <div className='mx-auto w-full max-w-[1280px] px-6 pt-32 pb-16 sm:px-8 sm:pt-36 lg:pt-40 lg:pb-20'>
        <div className='grid items-center gap-14 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-8 xl:gap-10'>
          <div>
            <motion.p
              className='orbit-reveal text-sm text-white/85'
              {...revealProps(0, prefersReduced)}
            >
              {EYEBROW}
            </motion.p>

            <motion.h1
              aria-label={HEADLINE_LABEL}
              className='orbit-display orbit-reveal mt-5 text-[clamp(2.6rem,5.2vw,4.8rem)] leading-[1.02] font-semibold tracking-[-0.03em]'
              {...revealProps(0.08, prefersReduced)}
            >
              {HEADLINE_LINES.map((line) => (
                <span key={line} className='block sm:whitespace-nowrap'>
                  {line}
                </span>
              ))}
            </motion.h1>

            <motion.div className='orbit-reveal' {...revealProps(0.16, prefersReduced)}>
              <Link
                href={CTA.href}
                className='mt-9 inline-flex h-14 items-center justify-center rounded-full bg-[#fdfdfd] px-9 text-base font-semibold text-[#141414] transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white'
              >
                {CTA.label}
              </Link>
            </motion.div>
          </div>

          <motion.div className='orbit-reveal' {...revealProps(0.12, prefersReduced)}>
            <TeamspaceCard />
          </motion.div>
        </div>

        <div className='mt-16 grid gap-4 sm:grid-cols-2 lg:mt-20 lg:grid-cols-4'>
          {HERO_PERKS.map((perk, index) => (
            <motion.article
              key={perk.title}
              className='orbit-reveal rounded-2xl border border-white/10 bg-[#232323] p-6 transition-colors hover:border-white/15'
              {...revealProps(0.24 + index * 0.05, prefersReduced)}
            >
              <h3 className='text-[1.2rem] leading-tight font-semibold tracking-tight text-[#fdfdfd]'>
                {perk.title}
              </h3>
              <p className='mt-2 text-sm leading-relaxed text-white/55'>{perk.copy}</p>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
