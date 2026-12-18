import policy from './src/config/test-target.cjs';
import { randomBytes } from 'node:crypto';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  envDir: false,
  test: {
    include: ['tests/**/*.test.ts'],
    exclude: ['tests/integration/**'],
    env: {
      NODE_ENV: 'test', LSG_OFFLINE: '1', LSG_ALLOW_TEST_DB: '', LSG_IT_PASSWORD: '', LOG_LEVEL: 'silent',
      DB_NAME: policy.target.fallback, DB_USER: 'offline', DB_HOST: policy.target.host, DB_PORT: '1',
      DB_PASSWORD: randomBytes(32).toString('hex'), JWT_SECRET: randomBytes(48).toString('hex'),
    },
  },
});
