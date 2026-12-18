'use client';

import { useEffect, useRef } from 'react';

const HERO_OPTIONS = {
  company: 'Teamspace',
  links: 'Features, Workflow',
  headline: 'Your study team,\nin one orbit.',
  accentWord: 'orbit',
  sub: 'Bring your group chat, kanban tasks, wiki notes, files and deadlines into one shared workspace — so your team ships the project on time, together.',
  primary: 'Sign In',
  primaryLink: '/auth/sign-in',
  secondary: 'Create Account',
  secondaryLink: '/auth/sign-up',
  proof: 'Chat · Kanban · Wiki · Files · Deadlines',
  caption: 'One workspace for every study team',
  headingLevel: 1,
  background: '#050a16',
  ink: '#eef4fb',
  accentColor: '#1BE5EE',
  image: '/ferrofluid/ferrofluid.webp',
  map: '/ferrofluid/ferrofluid-map.webp',
  displayFont: 'var(--font-newsreader), Georgia, serif',
  textFont: 'var(--font-newsreader), Georgia, serif',
  monoFont: 'var(--font-jetbrains-mono), ui-monospace, monospace'
} as const;

const NAV_TARGETS: Record<string, string> = {
  Features: '#features',
  Workflow: '#workflow'
};

type FerrofluidHeroHandle = {
  dispose: () => void;
};

/** Rewrites the module's placeholder bar links to the real page anchors and auth routes. */
function patchHeroLinks(host: HTMLElement) {
  const brand = host.querySelector<HTMLAnchorElement>('a.brand');
  if (brand) brand.setAttribute('href', '/');

  for (const anchor of host.querySelectorAll<HTMLAnchorElement>('.links a, .menu a')) {
    const label = anchor.querySelector('.label')?.textContent?.trim();
    const target = label ? NAV_TARGETS[label] : undefined;
    if (target) anchor.setAttribute('href', target);
  }
}

export default function FerrofluidHero() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let cancelled = false;
    let hero: FerrofluidHeroHandle | null = null;

    const start = async () => {
      try {
        const { createFerrofluid } = await import('./ferrofluid/ferrofluid.js');
        if (cancelled) return;

        hero = createFerrofluid(host, HERO_OPTIONS);
        patchHeroLinks(host);
      } catch (error) {
        console.error('Ferrofluid hero failed to start', error);
        if (!cancelled) host.replaceChildren();
      }
    };

    void start();

    return () => {
      cancelled = true;
      hero?.dispose();
      host.replaceChildren();
    };
  }, []);

  return (
    <div
      ref={hostRef}
      className='relative h-svh min-h-[560px] w-full overflow-hidden bg-[#050a16]'
    />
  );
}
