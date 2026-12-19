export type OrbitDeckFeature = {
  name: string;
  blurb: string;
  href: string;
  /** Hex approximation of the Orbit chart token, used by WebGL and inline glows. */
  color: string;
  /** Orbit chart token for DOM surfaces (cyan / violet / amber / mint / rose). */
  tone: string;
};

export const ORBIT_DECK_FEATURES: OrbitDeckFeature[] = [
  {
    name: 'Chat',
    blurb: 'Channels, DMs and threads stay beside the task or note they are about.',
    href: '/dashboard/chat',
    color: '#1BE5EE',
    tone: 'var(--chart-1)'
  },
  {
    name: 'Kanban',
    blurb: 'Turn the brief into cards, assign owners and drag work from backlog to done.',
    href: '/dashboard/kanban',
    color: '#A272FF',
    tone: 'var(--chart-2)'
  },
  {
    name: 'Wiki',
    blurb: 'Shared outlines, lecture notes and decisions, written once and easy to find.',
    href: '/dashboard/wiki',
    color: '#FCB953',
    tone: 'var(--chart-3)'
  },
  {
    name: 'Files',
    blurb: 'Slides, PDFs and drafts attached where the whole team can reach them.',
    href: '/dashboard/files',
    color: '#5CDE9B',
    tone: 'var(--chart-4)'
  },
  {
    name: 'Deadlines',
    blurb: 'Every due date on one calendar, with reminders before anything slips.',
    href: '/dashboard/deadlines',
    color: '#FD6178',
    tone: 'var(--chart-5)'
  }
];
