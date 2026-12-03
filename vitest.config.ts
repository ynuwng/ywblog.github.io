import { defineConfig } from 'vitest/config';

// Separate from vite.config.ts so tests don't load the build plugins
// (RSS fetch, compression).
export default defineConfig({
  esbuild: { jsx: 'automatic' },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
