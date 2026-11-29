import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

const ici = path.dirname(fileURLToPath(import.meta.url));

const config: NextConfig = {
  // Monorepo : le tracage des fichiers serveur part de la racine du depot.
  outputFileTracingRoot: path.join(ici, '../..'),
  turbopack: { root: path.join(ici, '../..') },
  poweredByHeader: false,
  // forbidden() : vraie reponse 403 quand le role ne donne pas acces a une page.
  experimental: { authInterrupts: true },
  compress: true,
  images: { unoptimized: true },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
        ],
      },
      {
        source: '/(fonts|audio)/(.*)',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ];
  },
};

export default config;
