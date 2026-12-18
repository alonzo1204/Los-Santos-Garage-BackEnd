import { defineConfig } from 'vitest/config';
import policy from './src/config/test-target.cjs';

policy.requireTarget(process.env, 'runner');

export default defineConfig({
  envDir: false,
  test: {
    include: ['tests/integration/**/*.postgres.test.ts'],
    fileParallelism: false,
    testTimeout: 60000,
    hookTimeout: 45000,
    env: { NODE_ENV: 'test', LSG_OFFLINE: '0', LOG_LEVEL: 'silent' },
  },
});
