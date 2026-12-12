import path from 'node:path';
import type { NextConfig } from 'next';
import { withSentryConfig } from '@sentry/nextjs';

// Define the base Next.js configuration
const baseConfig: NextConfig = {
  output: process.env.BUILD_STANDALONE === 'true' ? 'standalone' : undefined,
  // Pin workspace root: a stray package-lock.json in the parent user dir makes
  // Turbopack infer the wrong root, which breaks next/font internal modules.
  turbopack: {
    root: path.resolve(__dirname)
  },
  // LAN test hosting (Tailscale / Radmin / home WiFi): allow dev origins
  // so hydration + HMR work when accessed via LAN IP, not just localhost.
  // Range covers 192.168.x.x so DHCP IP changes don't break it.
  allowedDevOrigins: ['100.101.29.11', '26.237.25.80', '192.168.0.0/16'],
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'api.slingacademy.com',
        port: ''
      }
    ]
  },
  transpilePackages: ['geist'],
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production'
  },
  // S04: security headers on every route.
  async headers() {
    const isDev = process.env.NODE_ENV !== 'production';
    /**
     * `connect-src` is derived, not hand-listed (P-6).
     *
     * The browser talks to the backend over exactly one channel: the WebSocket to
     * `NEXT_PUBLIC_API_URL`. REST goes through the BFF (`/api/*`, same-origin) and
     * `getCurrentUser()` runs on the server, so there is no cross-origin HTTP
     * fetch to allow. The old list pinned `http://localhost:8000` (useless on that
     * path, and simply the wrong address on a LAN deployment) while allowing a
     * bare `ws:` — which is any host on the internet. Deriving the socket origin
     * keeps the LAN case working without widening anything.
     */
    const apiOrigin = (() => {
      try {
        return new URL(process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000').origin;
      } catch {
        return 'http://localhost:8000';
      }
    })();
    const apiSocket = apiOrigin.replace(/^http/, 'ws');
    // Next's HMR socket is same-origin; `'self'` covers ws in CSP3 but not in every
    // browser, and a dev-only entry is cheaper than a broken reload.
    const devSockets = isDev ? ' ws://localhost:3000 ws://127.0.0.1:3000' : '';
    // CSP: scripts need 'unsafe-eval' in dev (HMR) and 'unsafe-inline' for
    // Next inline bootstrap scripts; styles need 'unsafe-inline' (Tailwind/
    // shadcn inline style attributes + Next style tags). Tighten with nonces
    // when the app stops shipping inline scripts.
    const csp = [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      `connect-src 'self' ${apiSocket}${devSockets}`,
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'"
    ].join('; ');

    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()'
          }
        ]
      }
    ];
  }
};

let configWithPlugins = baseConfig;

// Conditionally enable Sentry configuration
if (!process.env.NEXT_PUBLIC_SENTRY_DISABLED) {
  configWithPlugins = withSentryConfig(configWithPlugins, {
    org: process.env.NEXT_PUBLIC_SENTRY_ORG,
    project: process.env.NEXT_PUBLIC_SENTRY_PROJECT,
    // Only print logs for uploading source maps in CI
    silent: !process.env.CI,

    // Upload a larger set of source maps for prettier stack traces (increases build time)
    widenClientFileUpload: true,

    // Route browser requests to Sentry through a Next.js rewrite to circumvent ad-blockers.
    tunnelRoute: '/monitoring',

    // Disable Sentry telemetry
    telemetry: false,

    // Sentry v10: moved under webpack namespace
    webpack: {
      reactComponentAnnotation: {
        enabled: true
      },
      treeshake: {
        removeDebugLogging: true
      }
    },

    // Disable source map upload when org/project are not configured
    sourcemaps: {
      disable: !process.env.NEXT_PUBLIC_SENTRY_ORG || !process.env.NEXT_PUBLIC_SENTRY_PROJECT
    }
  });
}

const nextConfig = configWithPlugins;
export default nextConfig;
