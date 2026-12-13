import type { NextConfig } from 'next';

const config: NextConfig = {
  poweredByHeader: false,
  // Whole-workspace backups can be saved to an account; the backup format allows up to 10 MB.
  experimental: { serverActions: { bodySizeLimit: '11mb' } },
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
      ],
    }];
  },
};

export default config;
