import { defineConfig } from 'vitest/config';

if (process.env.NODE_ENV !== 'test' || process.env.LSG_ALLOW_TEST_DB !== 'lsg-test' ||
    process.env.DB_TEST_NAME !== 'lsg-test') {
  throw new Error('Explicit PostgreSQL test authorization and target required');
}

export default defineConfig({
  test: {
    include: ['tests/integration/**/*.postgres.test.ts'],
    fileParallelism: false,
    testTimeout: 20000,
    env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
  },
});
