import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Pure TypeScript only. React Native tests (*.test.tsx) run under jest-expo, see jest.config.js.
    include: ['packages/**/*.test.ts', 'backend/**/*.test.ts', 'scripts/**/*.test.ts', 'apps/web/**/*.test.ts'],
    environment: 'node',
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
});
