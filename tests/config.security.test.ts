import { describe, expect, it, vi } from 'vitest';
import { envSchema } from '../src/config/env';
import { sequelize } from '../src/config/database';
import { testHooks } from '../src/config/test-target.cjs';

describe('cookie policy', () => {
  it.each([
    ['development', 'lax', 'false', true],
    ['test', 'none', 'false', false],
    ['development', 'none', 'true', true],
    ['production', 'strict', 'false', false],
    ['production', 'lax', 'true', true],
    ['production', 'none', 'true', true],
  ] as const)('%s %s secure=%s', (mode, sameSite, secure, ok) => {
    expect(envSchema.safeParse({
      ...process.env, NODE_ENV: mode, AUTH_COOKIE_SAME_SITE: sameSite, AUTH_COOKIE_SECURE: secure,
    }).success).toBe(ok);
  });
});

describe('test database isolation', () => {
  const env = { NODE_ENV: 'test', LSG_ALLOW_TEST_DB: 'lsg-test', DB_NAME: 'lsg_development' };
  const target = { database: 'lsg-test', host: 'localhost', port: 5432 };
  it('blocks the normal suite before opening a socket', async () => {
    expect(process.env.LSG_ALLOW_TEST_DB).toBe('');
    await expect(sequelize.authenticate()).rejects.toThrow('Test database connection blocked');
  });
  it.each([{ database: 'lsg_test' }, { database: 'lsg_development' }, { host: 'remote' }, { port: 5433 }])(
    'rejects unexpected configuration %o', override => {
      expect(() => testHooks(env).beforeConnect({ ...target, ...override })).toThrow();
    });
  it.each([{ NODE_ENV: 'production' }, { DB_NAME: 'lsg-test' }, { LSG_ALLOW_TEST_DB: '' }])(
    'requires an isolated environment %o', override => {
      expect(() => testHooks({ ...env, ...override }).beforeConnect(target)).toThrow();
    });
  it.each([{ db: 'other' }, { schema: 'other' }, { address: '192.0.2.1' }, { port: 5433 }])(
    'closes a mismatched live connection %o', async override => {
      const end = vi.fn();
      const query = vi.fn().mockResolvedValue({ rows: [
        { db: 'lsg-test', schema: 'public', address: '::1', port: 5432, ...override },
      ] });
      await expect(testHooks(env).afterConnect({ query, end })).rejects.toThrow();
      expect(end).toHaveBeenCalledOnce();
    });
  it('accepts the isolated local destination', async () => {
    testHooks(env).beforeConnect(target);
    await testHooks(env).afterConnect({
      query: async () => ({ rows: [{ db: 'lsg-test', schema: 'public', address: '127.0.0.1', port: 5432 }] }),
    });
  });
});
