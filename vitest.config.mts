import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    exclude: ['tests/integration/**'],
    env: { NODE_ENV: 'test', LSG_ALLOW_TEST_DB: '', LOG_LEVEL: 'silent' },
  },
});
