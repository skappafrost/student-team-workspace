'use client';

import { useEffect } from 'react';

// global-error replaces the root layout when it errors, so globals.css is not
// loaded here — styles must be inline and self-contained.
export default function GlobalError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Lazy-load Sentry so a build-time instrumentation failure never takes
    // down the global error boundary itself. The catch is required: without
    // it, a failed chunk load (offline LAN deploy, blocked CDN, standalone
    // build without Sentry env) becomes an unhandled rejection inside the
    // last-resort boundary.
    import('@sentry/nextjs')
      .then((Sentry) => {
        Sentry.captureException(error);
      })
      .catch(() => {
        // Error reporting is best-effort here — never break the fallback UI.
      });
  }, [error]);

  return (
    <html lang='en'>
      <body
        style={{
          margin: 0,
          display: 'flex',
          minHeight: '100vh',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem',
          color: '#e8eefc',
          fontFamily: 'system-ui, sans-serif',
          background:
            'radial-gradient(60% 55% at 15% 12%, rgba(27, 229, 238, 0.2), transparent 70%), radial-gradient(55% 50% at 85% 88%, rgba(162, 114, 255, 0.22), transparent 72%), #060b18'
        }}
      >
        <div
          style={{
            textAlign: 'center',
            padding: '2rem 1.75rem',
            maxWidth: '26rem',
            borderRadius: '1.25rem',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            background: 'rgba(255, 255, 255, 0.04)',
            boxShadow:
              'inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 32px 80px -42px rgba(27, 229, 238, 0.45)'
          }}
        >
          <div
            aria-hidden='true'
            style={{
              width: '2.5rem',
              height: '2.5rem',
              margin: '0 auto 1rem',
              borderRadius: '9999px',
              background:
                'radial-gradient(circle at 35% 30%, #b6f8fc, #1be5ee 38%, #a272ff 72%, #0c1421)',
              boxShadow: '0 0 24px -4px rgba(27, 229, 238, 0.9)'
            }}
          />
          <h1
            style={{
              fontSize: '1.5rem',
              marginBottom: '0.5rem',
              letterSpacing: '-0.02em',
              textShadow: '0 0 24px rgba(27, 229, 238, 0.45)'
            }}
          >
            Something went wrong
          </h1>
          <p style={{ color: '#9fb0d0', marginBottom: '1.25rem' }}>
            An unexpected error occurred. Please try again.
          </p>
          <button
            onClick={() => reset()}
            style={{
              padding: '0.55rem 1.35rem',
              borderRadius: '0.75rem',
              border: '1px solid rgba(27, 229, 238, 0.5)',
              background: 'rgba(27, 229, 238, 0.12)',
              color: '#eafcff',
              font: 'inherit',
              cursor: 'pointer',
              boxShadow: '0 0 28px -12px rgba(27, 229, 238, 0.9)'
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
