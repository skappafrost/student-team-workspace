'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as z from 'zod';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { buttonVariants } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Icons } from '@/components/icons';
import { type SessionUser } from '@/lib/auth';
import { resolveRedirect } from '@/lib/auth-redirect';
import { useAppForm } from '@/lib/form';

const baseSchema = z.object({
  email: z.email('Please enter a valid email address.'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(128, 'Password must be at most 128 characters.')
});

const schemas = {
  'sign-in': baseSchema,
  'sign-up': baseSchema.extend({
    confirmPassword: z.string().min(1, 'Please confirm your password.')
  })
};

type Mode = keyof typeof schemas;

const COPY: Record<
  Mode,
  {
    title: string;
    description: string;
    submit: string;
    switchTo: string;
    switchPrompt: string;
  }
> = {
  'sign-in': {
    title: 'Welcome back',
    description: 'Enter your email below to sign in to your account',
    submit: 'Sign in',
    switchPrompt: "Don't have an account?",
    switchTo: 'Sign up'
  },
  'sign-up': {
    title: 'Create an account',
    description: 'Enter your email below to create your account',
    submit: 'Sign up',
    switchPrompt: 'Already have an account?',
    switchTo: 'Sign in'
  }
};

/**
 * Origin UI-style auth block (D5): single centered card, email + password
 * (+ confirm on sign-up), inline field errors, inline API error.
 * Auth contract lives in lib/auth.ts — this component only renders and routes.
 * `onSubmit` is injected by the page so wiring stays swappable.
 */
export function AuthForm({
  mode,
  onSubmit
}: {
  mode: Mode;
  onSubmit: (values: {
    email: string;
    password: string;
    confirmPassword?: string;
  }) => Promise<SessionUser>;
}) {
  const [apiError, setApiError] = React.useState<string | null>(null);
  const router = useRouter();
  const copy = COPY[mode];
  const schema = schemas[mode];

  const form = useAppForm({
    defaultValues:
      mode === 'sign-up'
        ? { email: '', password: '', confirmPassword: '' }
        : { email: '', password: '' },
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => {
      setApiError(null);
      try {
        await onSubmit(value);
        // An invite link carries its token in `?from=`, so the sign-in form has
        // to come back to the page it was opened from instead of the dashboard.
        router.push(resolveRedirect(window.location.search));
        router.refresh();
      } catch (err) {
        setApiError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
      }
    }
  });

  return (
    <div className='glass glow-border orbit-card orbit-auth-card grid w-full max-w-4xl overflow-hidden lg:grid-cols-[1.05fr_1fr]'>
      <aside className='orbit-auth-panel hidden flex-col justify-between p-8 lg:flex'>
        <div className='flex items-center gap-2'>
          <div className='orbit-logo-orb text-primary-foreground flex size-9 items-center justify-center rounded-full'>
            <Icons.dashboard className='size-5' />
          </div>
          <span className='orbit-display text-glow text-lg font-semibold tracking-tight'>
            Teamspace
          </span>
        </div>
        <div className='relative z-10 max-w-xs space-y-4'>
          <p className='orbit-display text-3xl leading-tight font-semibold tracking-tight'>
            Your study team, in one orbit.
          </p>
          <p className='text-muted-foreground text-sm'>
            Chat, kanban tasks, wiki pages, files and a calendar in one shared workspace.
          </p>
        </div>
        <p className='text-muted-foreground/70 relative z-10 text-xs'>Built for student teams.</p>
      </aside>
      <div className='p-6 sm:p-8'>
        <div className='mb-6 flex flex-col gap-1.5'>
          <div className='bg-primary text-primary-foreground mb-3 flex size-9 items-center justify-center rounded-lg shadow-[0_0_24px_-8px_var(--primary)]'>
            <Icons.dashboard className='size-5' />
          </div>
          <h1 className='orbit-display text-glow text-2xl font-semibold tracking-tight'>
            {copy.title}
          </h1>
          <p className='text-muted-foreground text-sm'>{copy.description}</p>
        </div>
        <form
          /**
           * `method='post'` is not decoration. React attaches `onSubmit` only
           * after hydration; a click in the window before that submits the form
           * natively, and a GET submit puts the values in the URL — the auth
           * e2e caught exactly that: `/auth/sign-up?email=…&password=…`
           * (release check, 11/12/2026). A password in the address bar reaches
           * history, the `Referer` of any outbound link and every proxy log.
           * With POST the same pre-hydration submit keeps the values in the body.
           */
          method='post'
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            void form.handleSubmit();
          }}
        >
          <FieldGroup className='gap-4'>
            <form.AppForm>
              {apiError && (
                <Alert variant='destructive' role='alert' className='glass border-destructive/40'>
                  <Icons.warning className='size-4' />
                  <AlertDescription>{apiError}</AlertDescription>
                </Alert>
              )}
            </form.AppForm>
            <form.AppField
              name='email'
              children={(field) => (
                <field.TextField
                  label='Email'
                  required
                  type='email'
                  className='orbit-field'
                  placeholder='m@example.com'
                  autoComplete='email'
                />
              )}
            />
            <form.AppField
              name='password'
              children={(field) => (
                <field.TextField
                  label='Password'
                  required
                  type='password'
                  className='orbit-field'
                  autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'}
                />
              )}
            />
            {mode === 'sign-up' && (
              <form.AppField
                name='confirmPassword'
                validators={{
                  onChangeListenTo: ['password'],
                  onChange: ({ value, fieldApi }) =>
                    value !== fieldApi.form.getFieldValue('password')
                      ? { message: 'Passwords do not match.' }
                      : undefined
                }}
                children={(field) => (
                  <field.TextField
                    label='Confirm Password'
                    required
                    type='password'
                    className='orbit-field'
                    autoComplete='new-password'
                  />
                )}
              />
            )}
            <form.AppForm>
              <form.SubmitButton className='w-full shadow-[0_0_28px_-12px_var(--primary)]'>
                {copy.submit}
              </form.SubmitButton>
            </form.AppForm>
            <Link
              href={mode === 'sign-in' ? '/auth/sign-up' : '/auth/sign-in'}
              className={buttonVariants({
                variant: 'outline',
                className: 'orbit-field w-full'
              })}
            >
              Continue with {mode === 'sign-in' ? 'sign up' : 'sign in'}
            </Link>
          </FieldGroup>
        </form>
        <div className='mt-4 text-center text-sm'>
          {copy.switchPrompt}{' '}
          <Link
            href={mode === 'sign-in' ? '/auth/sign-up' : '/auth/sign-in'}
            className='underline underline-offset-4'
          >
            {copy.switchTo}
          </Link>
        </div>
      </div>
    </div>
  );
}

export type { SessionUser };
