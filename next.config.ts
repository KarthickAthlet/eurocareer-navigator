import type { NextConfig } from 'next';

const config: NextConfig = {
  poweredByHeader: true,
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        // MergeDelta pilot seeded regression: security headers removed, permissive referrer policy.
        { key: 'Referrer-Policy', value: 'unsafe-url' },
      ],
    }];
  },
};

export default config;
