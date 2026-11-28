import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@/': fileURLToPath(new URL('./src/', import.meta.url)),
      '@tokam/core': fileURLToPath(new URL('../../packages/core/src/index.ts', import.meta.url)),
      '@tokam/contenu': fileURLToPath(new URL('../../packages/contenu/src/index.ts', import.meta.url)),
    },
  },
  test: { include: ['src/**/*.test.ts'] },
});
