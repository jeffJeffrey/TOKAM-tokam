import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Tests run against the sources, so `pnpm test` never depends on a prior build.
  resolve: {
    alias: {
      '@tokam/core': fileURLToPath(new URL('./packages/core/src/index.ts', import.meta.url)),
      '@tokam/contenu': fileURLToPath(new URL('./packages/contenu/src/index.ts', import.meta.url)),
    },
  },
  test: {
    include: ['packages/*/src/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['packages/*/src/**/*.ts'],
      exclude: ['**/*.test.ts', '**/index.ts'],
    },
  },
});
