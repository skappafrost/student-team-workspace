'use client';

import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';

export default function NotFound() {
  const router = useRouter();

  return (
    <div className='orbit-auth-backdrop relative flex min-h-svh flex-col items-center justify-center overflow-hidden px-4 text-center'>
      <span className='orbit-display from-primary via-primary/80 bg-linear-to-b to-transparent bg-clip-text text-[8rem] leading-none font-bold text-transparent sm:text-[10rem]'>
        404
      </span>
      <h2 className='orbit-display my-2 text-2xl font-bold tracking-tight'>
        Something&apos;s missing
      </h2>
      <p className='text-muted-foreground max-w-md text-sm'>
        Sorry, the page you are looking for doesn&apos;t exist or has been moved.
      </p>
      <div className='mt-8 flex justify-center gap-2'>
        <Button
          onClick={() => router.back()}
          variant='default'
          size='lg'
          className='shadow-[0_0_28px_-12px_var(--primary)]'
        >
          Go back
        </Button>
        <Button onClick={() => router.push('/dashboard')} variant='outline' size='lg'>
          Back to Home
        </Button>
      </div>
    </div>
  );
}
