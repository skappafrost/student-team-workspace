'use client';

import { AuthForm } from '../AuthForm';
import { signIn } from '@/lib/auth';

export default function SignInPage() {
  return (
    <div className='orbit-auth-backdrop flex min-h-svh items-center justify-center p-4 sm:p-6'>
      <AuthForm mode='sign-in' onSubmit={(values) => signIn(values.email, values.password)} />
    </div>
  );
}
