import type { NextConfig } from 'next';
const config: NextConfig = {
  // Capture build inputs in the compiled server, independent of runtime overrides.
  env: {
    FRL_COMPILED_ORIGIN: process.env.PUBLIC_ORIGIN || 'https://fragrancereviewlab.org',
    FRL_COMPILED_SHA: process.env.FRL_RELEASE_SHA || 'unknown',
  },
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
      {
        source: '/((?!embed/reviews$).*)',
        headers: [{ key: 'X-Frame-Options', value: 'DENY' }],
      },
    ];
  },
};
export default config;
