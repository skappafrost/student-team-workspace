'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';

const NAV_LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'Workflow', href: '#workflow' }
];

function Wordmark() {
  return (
    <Link
      href='/'
      aria-label='Teamspace home'
      className='group flex items-center gap-2.5 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary'
    >
      <span
        aria-hidden='true'
        className='orbit-logo-orb flex h-7 w-7 items-center justify-center rounded-full transition-transform duration-300 group-hover:scale-105'
      >
        <span className='h-1.5 w-1.5 rounded-full bg-white/95' />
      </span>
      <span className='orbit-display text-base font-semibold tracking-tight text-foreground'>
        Teamspace
      </span>
    </Link>
  );
}

export default function OrbitNavbar() {
  const prefersReduced = useReducedMotion() === true;
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const hoverLift = prefersReduced ? undefined : { y: -1 };

  return (
    <header className='pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4 sm:top-5'>
      <motion.nav
        aria-label='Primary'
        initial={{ y: -24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={prefersReduced ? { duration: 0 } : { duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className={cn(
          'glass glow-border orbit-pill orbit-reveal pointer-events-auto flex w-full max-w-5xl items-center justify-between gap-3 py-2 pr-2 pl-4 sm:gap-6 sm:pr-2.5 sm:pl-5',
          scrolled && 'orbit-nav-scrolled'
        )}
      >
        <Wordmark />

        <div className='hidden items-center gap-1 sm:flex'>
          {NAV_LINKS.map((link) => (
            <motion.a
              key={link.href}
              href={link.href}
              whileHover={hoverLift}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className='group relative rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'
            >
              {link.label}
              <span
                aria-hidden='true'
                className='absolute inset-x-3 -bottom-0.5 h-px origin-left scale-x-0 bg-linear-to-r from-primary to-accent transition-transform duration-300 group-hover:scale-x-100'
              />
            </motion.a>
          ))}
        </div>

        <div className='flex items-center gap-1 sm:gap-1.5'>
          <motion.div whileHover={hoverLift} transition={{ duration: 0.18, ease: 'easeOut' }}>
            <Link
              href='/auth/sign-in'
              className='inline-flex h-9 items-center rounded-full px-3 text-xs font-semibold text-foreground/85 transition-colors hover:bg-white/10 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:px-4 sm:text-sm'
            >
              Sign In
            </Link>
          </motion.div>
          <motion.div whileHover={hoverLift} transition={{ duration: 0.18, ease: 'easeOut' }}>
            <Link
              href='/auth/sign-up'
              className='inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-semibold text-primary-foreground shadow-[0_0_24px_-8px_var(--primary)] transition-shadow duration-200 hover:shadow-[0_0_34px_-6px_var(--primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:px-4 sm:text-sm'
            >
              Create Account
              <Icons.arrowRight className='hidden h-3.5 w-3.5 sm:block' />
            </Link>
          </motion.div>
        </div>
      </motion.nav>
    </header>
  );
}
