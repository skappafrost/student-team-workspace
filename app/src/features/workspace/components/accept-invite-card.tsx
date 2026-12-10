'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { buttonVariants } from '@/components/ui/button';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
    <div className='flex min-h-svh items-center justify-center p-4'>
      <Card className='w-full max-w-md'>
        <CardHeader>
          <CardTitle className='flex items-center gap-2'>
            <Icons.teams className='size-5' />
            Join a workspace
          </CardTitle>
          <CardDescription>
            This link was created by an admin of a Student Team Workspace workspace.
          </CardDescription>
        </CardHeader>
        <CardContent className='space-y-4'>
          {!token ? (
            <Alert variant='destructive'>
              <AlertTitle>This link is incomplete</AlertTitle>
              <AlertDescription>
                It carries no invitation token. Ask the person who invited you to send the full
                link.
              </AlertDescription>
            </Alert>
          ) : state === 'done' ? (
            <Alert>
              <AlertTitle>You joined the workspace</AlertTitle>
              <AlertDescription>
                {role ? `Role: ${role}.` : ''} You can open the dashboard now.
              </AlertDescription>
            </Alert>
          ) : !signedInEmail ? (
            <Alert>
              <AlertTitle>Sign in first</AlertTitle>
              <AlertDescription>
                The invitation only works for the account whose email address it names. Sign in
                with that address, then you will come back here.
              </AlertDescription>
            </Alert>
          ) : (
            <Alert>
              <AlertTitle>Signed in as {signedInEmail}</AlertTitle>
              <AlertDescription>
                Accepting adds this account to the workspace. If the invitation was sent to a
                different address, sign out and sign in as that one.
              </AlertDescription>
            </Alert>
          )}

          {error ? (
            <Alert variant='destructive'>
              <AlertTitle>The invitation was not accepted</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          {!token ? null : state === 'done' ? (
            <Link href='/dashboard' className={buttonVariants({ className: 'w-full' })}>
              Open dashboard
            </Link>
          ) : !signedInEmail ? (
            <Link href={signInHref} className={buttonVariants({ className: 'w-full' })}>
              Sign in to accept
            </Link>
          ) : (
            <Button
              type='button'
              className='w-full'
              disabled={state === 'submitting'}
              onClick={() => void acceptInvitation()}
            >
              {state === 'submitting' ? 'Accepting…' : 'Accept invitation'}
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
