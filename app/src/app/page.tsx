import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { Icons } from '@/components/icons';
import HeroSection from '@/components/landing/hero-section';
import OrbitNavbar from '@/components/landing/orbit-navbar';
import ScrollStory from '@/components/landing/scroll-story';
import { cn } from '@/lib/utils';

const FEATURES = [
  {
    icon: Icons.kanban,
    title: 'Kanban tasks',
    copy: 'Turn the brief into cards, assign owners and drag work from backlog to done.',
    tone: 'border-primary/20 bg-primary/10 text-primary'
  },
  {
    icon: Icons.chat,
    title: 'Team chat',
    copy: 'Channels, DMs and threads stay beside the task or note they are about.',
    tone: 'border-accent/20 bg-accent/10 text-accent'
  },
  {
    icon: Icons.wiki,
    title: 'Wiki notes',
    copy: 'Shared outlines, lecture notes and decisions, written once and easy to find.',
    tone: 'border-chart-3/20 bg-chart-3/10 text-chart-3'
  },
  {
    icon: Icons.workspace,
    title: 'Files',
    copy: 'Slides, PDFs and drafts attached where the whole team can reach them.',
    tone: 'border-primary/20 bg-primary/10 text-primary'
  },
  {
    icon: Icons.calendar,
    title: 'Deadlines',
    copy: 'Every due date on one calendar, with reminders before anything slips.',
    tone: 'border-accent/20 bg-accent/10 text-accent'
  }
];

export default async function LandingPage() {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get('session_token')?.value;
  const isAuthenticated = Boolean(sessionCookie);

  if (isAuthenticated) {
    // Redirect authenticated users to dashboard
    redirect('/dashboard/overview');
  }

  return (
    <div className='orbit-landing bg-background text-foreground relative min-h-svh overflow-x-clip'>
      <OrbitNavbar />

      <main>
        <HeroSection />

        <section id='features' className='relative scroll-mt-24 py-24 sm:py-32'>
          <div
            aria-hidden='true'
            className='pointer-events-none absolute inset-0 -z-10 overflow-hidden'
          >
            <div className='orbit-glow-cyan absolute top-[10%] right-[-18%] h-[60vh] w-[60vh]' />
          </div>

          <div className='mx-auto max-w-7xl px-6 sm:px-8'>
            <div className='max-w-2xl'>
              <p className='text-primary text-[0.68rem] font-semibold tracking-[0.26em] uppercase'>
                Everything in one place
              </p>
              <h2 className='orbit-display mt-3 text-3xl leading-[1.04] font-semibold tracking-tight sm:text-4xl lg:text-5xl'>
                One workspace for the whole project.
              </h2>
              <p className='text-muted-foreground mt-4 text-base leading-relaxed sm:text-lg'>
                Teamspace replaces the scattered group chat with a shared home for tasks, notes,
                files and deadlines — built for the way student teams actually work.
              </p>
            </div>

            <div className='mt-14 grid gap-4 md:grid-cols-2 lg:grid-cols-6'>
              {FEATURES.map((feature, index) => {
                const FeatureIcon = feature.icon;

                return (
                  <article
                    key={feature.title}
                    className={cn(
                      'glass glow-border orbit-card orbit-lift group relative overflow-hidden p-6 sm:p-7',
                      index < 3 ? 'lg:col-span-2' : 'lg:col-span-3'
                    )}
                  >
                    <div
                      className={cn(
                        'flex h-10 w-10 items-center justify-center rounded-xl border',
                        feature.tone
                      )}
                    >
                      <FeatureIcon className='h-5 w-5' />
                    </div>
                    <h3 className='orbit-display mt-5 text-xl font-semibold tracking-tight'>
                      {feature.title}
                    </h3>
                    <p className='text-muted-foreground mt-2 text-sm leading-relaxed'>
                      {feature.copy}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <ScrollStory />

        <section className='relative overflow-hidden px-6 py-24 sm:px-8 sm:py-32'>
          <div
            aria-hidden='true'
            className='pointer-events-none absolute inset-0 -z-10 overflow-hidden'
          >
            <div className='orbit-glow-cyan absolute top-1/2 left-1/2 h-[70vh] w-[70vh] -translate-x-1/2 -translate-y-1/2' />
            <div className='orbit-glow-violet absolute top-[35%] left-[62%] h-[55vh] w-[55vh] -translate-x-1/2 -translate-y-1/2' />
          </div>

          <div className='glass glow-border orbit-card relative mx-auto max-w-5xl overflow-hidden px-6 py-16 text-center sm:px-12 sm:py-20'>
            <div
              aria-hidden='true'
              className='orbit-grid pointer-events-none absolute inset-0 opacity-60'
            />
            <div className='relative'>
              <p className='text-primary text-[0.68rem] font-semibold tracking-[0.26em] uppercase'>
                Ready when your team is
              </p>
              <h2 className='orbit-display mx-auto mt-4 max-w-3xl text-4xl leading-[1.02] font-semibold tracking-tight sm:text-5xl lg:text-6xl'>
                Bring your next project{' '}
                <span className='from-primary via-[#8be9f2] to-accent bg-linear-to-r bg-clip-text text-transparent'>
                  into orbit.
                </span>
              </h2>
              <p className='text-muted-foreground mx-auto mt-5 max-w-xl text-base leading-relaxed sm:text-lg'>
                One workspace for your chat, kanban tasks, wiki notes, files and deadlines — free
                for student teams.
              </p>
              <div className='mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row'>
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
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className='relative border-t border-white/10'>
        <div className='text-muted-foreground mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 py-10 text-sm sm:flex-row sm:px-8'>
          <div className='flex items-center gap-2.5'>
            <span
              aria-hidden='true'
              className='orbit-logo-orb flex h-7 w-7 items-center justify-center rounded-full'
            >
              <span className='h-1.5 w-1.5 rounded-full bg-white/95' />
            </span>
            <span className='orbit-display font-semibold text-foreground'>Teamspace</span>
            <span className='text-muted-foreground/70 hidden sm:inline'>
              — study teams, in one orbit.
            </span>
          </div>
          <p>© 2026 Teamspace. Built for student teams.</p>
        </div>
      </footer>
    </div>
  );
}
