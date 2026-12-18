'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { buttonVariants } from '@/components/ui/button';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';

/**
 * The end of an invite link: `/invites/accept?token=…`.
 *
 * Acceptance is an explicit click, not a page load — a mail scanner or a
 * prefetch should not be able to join someone to a workspace. The backend also
 * refuses unless the signed-in account's address matches the one the invitation
 * names, so the copy here says "sign in as the invited address" rather than
 * pretending any account can redeem it.
 */
export function AcceptInviteCard({
  token,
  signedInEmail
}: {
  token: string;
  signedInEmail: string | null;
}) {
  const [state, setState] = useState<'idle' | 'submitting' | 'done'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null);

  const signInHref = `/auth/sign-in?from=${encodeURIComponent(`/invites/accept?token=${token}`)}`;

  async function acceptInvitation() {
    setState('submitting');
    setError(null);
    try {
      const res = await fetch('/api/invites/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
        credentials: 'include'
      });
      const data = (await res.json().catch(() => ({}))) as {
        membership?: { role?: string };
        error?: string;
      };
      if (!res.ok) {
        setState('idle');
        setError(data.error || `Could not accept the invitation (${res.status})`);
        return;
      }
      setRole(data.membership?.role ?? null);
      setState('done');
    } catch {
      setState('idle');
      setError('Could not reach the server. Try again.');
    }
  }

  return (
    <div className='orbit-auth-backdrop flex min-h-svh items-center justify-center p-4 sm:p-6'>
      <div className='glass glow-border orbit-card orbit-auth-card w-full max-w-md p-6 sm:p-8'>
        <div className='mb-6 space-y-1.5'>
          <div className='bg-primary text-primary-foreground mb-3 flex size-9 items-center justify-center rounded-lg shadow-[0_0_24px_-8px_var(--primary)]'>
            <Icons.teams className='size-5' />
          </div>
          <h1 className='orbit-display text-glow flex items-center gap-2 text-2xl font-semibold tracking-tight'>
            Join a workspace
          </h1>
          <p className='text-muted-foreground text-sm'>
            This link was created by an admin of a Student Team Workspace workspace.
          </p>
        </div>
        <div className='space-y-4'>
          {!token ? (
            <Alert variant='destructive' className='glass border-destructive/40'>
              <AlertTitle>This link is incomplete</AlertTitle>
              <AlertDescription>
                It carries no invitation token. Ask the person who invited you to send the full
                link.
              </AlertDescription>
            </Alert>
          ) : state === 'done' ? (
            <Alert className='glass border-primary/35'>
              <AlertTitle>You joined the workspace</AlertTitle>
              <AlertDescription>
                {role ? `Role: ${role}.` : ''} You can open the dashboard now.
              </AlertDescription>
            </Alert>
          ) : !signedInEmail ? (
            <Alert className='glass border-border/60'>
              <AlertTitle>Sign in first</AlertTitle>
              <AlertDescription>
                The invitation only works for the account whose email address it names. Sign in with
                that address, then you will come back here.
              </AlertDescription>
            </Alert>
          ) : (
            <Alert className='glass border-border/60'>
              <AlertTitle>Signed in as {signedInEmail}</AlertTitle>
              <AlertDescription>
                Accepting adds this account to the workspace. If the invitation was sent to a
                different address, sign out and sign in as that one.
              </AlertDescription>
            </Alert>
          )}

          {error ? (
            <Alert variant='destructive' className='glass border-destructive/40'>
              <AlertTitle>The invitation was not accepted</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          {!token ? null : state === 'done' ? (
            <Link
              href='/dashboard'
              className={buttonVariants({
                className: 'w-full shadow-[0_0_28px_-12px_var(--primary)]'
              })}
            >
              Open dashboard
            </Link>
          ) : !signedInEmail ? (
            <Link
              href={signInHref}
              className={buttonVariants({
                className: 'w-full shadow-[0_0_28px_-12px_var(--primary)]'
              })}
            >
              Sign in to accept
            </Link>
          ) : (
            <Button
              type='button'
              className='w-full shadow-[0_0_28px_-12px_var(--primary)]'
              disabled={state === 'submitting'}
              onClick={() => void acceptInvitation()}
            >
              {state === 'submitting' ? 'Accepting…' : 'Accept invitation'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
