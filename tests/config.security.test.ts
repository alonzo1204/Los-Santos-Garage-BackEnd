import { describe, expect, it, vi } from 'vitest';
import { envSchema } from '../src/config/env';
import { sequelize } from '../src/config/database';
import { randomBytes } from 'node:crypto';
import { files, checkInventory, checkConstraints } from '../src/config/test-schema.cjs';
import { assertApplicationTarget, checkCli, target, requireTarget, testHooks } from '../src/config/test-target.cjs';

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
  const env = {
    NODE_ENV: 'test', LSG_ALLOW_TEST_DB: target.database, DB_NAME: target.fallback,
    DB_TEST_NAME: target.database, DB_HOST: target.host, DB_USER: target.runner,
    DB_PORT: String(target.port), DB_SSL: 'false', LSG_IT_PASSWORD: randomBytes(24).toString('hex'),
  };
  const config = {
    database: target.database, username: target.runner, host: target.host,
    port: target.port, password: env.LSG_IT_PASSWORD,
  };
  const row = {
    db: target.database, owner: target.owner, username: target.runner, login: target.runner,
    address: target.host, port: target.port, schema: 'public', ddl: false, elevated: false,
    path_ok: true, usage_ok: true,
  };

  it('blocks normal tests before socket acquisition', async () => {
    expect(process.env.LSG_OFFLINE).toBe('1');
    const connect = vi.spyOn(sequelize.connectionManager as unknown as { connect(): Promise<void> }, 'connect')
      .mockRejectedValue(new Error('Unexpected database call'));
    try {
      await expect(sequelize.authenticate()).rejects.toThrow('Test database connection blocked');
      expect(connect).not.toHaveBeenCalled();
    } finally {
      connect.mockRestore();
    }
  });
  it.each([{ database: 'lsg-test' }, { database: 'lsg_test' }, { database: 'lsg_development' },
    { host: 'localhost' }, { host: 'remote' }, { port: 5432 }, { username: target.migrator },
    { username: 'lsg_app' }, { password: '' }, { dialectOptions: { connectionString: 'invalid' } }])(
    'blocks connection overrides %o', override => {
      expect(() => testHooks(env).beforeConnect({ ...config, ...override })).toThrow();
    });
  it.each([{ NODE_ENV: 'production' }, { DB_NAME: 'lsg_development' }, { DB_PORT: '5432' },
    { DB_TEST_NAME: 'lsg-test' }, { LSG_ALLOW_TEST_DB: '' }, { DB_USER: target.owner },
    { DB_PASSWORD: 'forbidden' }, { LSG_IT_PASSWORD: '' }, { PGOPTIONS: 'invalid' },
    { DATABASE_URL: 'invalid' }])('rejects unsafe process settings %o', override => {
      expect(() => requireTarget({ ...env, ...override }, 'runner')).toThrow();
    });
  it.each([{ db: 'other' }, { schema: 'other' }, { address: '::1' }, { port: 5432 },
    { login: target.migrator }, { username: target.owner }, { owner: 'postgres' },
    { elevated: true }, { ddl: true }, { path_ok: false }, { usage_ok: false }])(
    'closes a mismatched connection %o', async override => {
      const end = vi.fn();
      const query = vi.fn().mockResolvedValue({ rows: [{ ...row, ...override }] });
      await expect(testHooks(env).afterConnect({ query, end })).rejects.toThrow();
      expect(end).toHaveBeenCalledOnce();
      expect(query).toHaveBeenCalledOnce();
    });
  it('keeps migration scripts restricted even with missing authorization', () => {
    expect(() => checkCli(['db:migrate', '--env', 'test'], {})).toThrow();
    expect(() => checkCli(['db:migrate'], { ...env, DB_USER: target.migrator })).toThrow();
    expect(checkCli(['db:migrate'], { NODE_ENV: 'development' })).toBe(false);
    expect(() => checkCli(['db:migrate', '--env', 'development'], env)).toThrow();
  });

  it('checks a coherent migration prefix and fails on a wrong owner', () => {
    const tables = ['sequelize_meta', 'roles'].map(name => ({
      name, owner: target.migrator, kind: 'r', rls: false,
    }));
    checkInventory(tables, files.slice(0, 1), false, target.migrator);
    expect(() => checkInventory(tables, files.slice(0, 1), false, target.owner)).toThrow();
    expect(() => checkInventory(tables, files.slice(0, 2), false, target.migrator)).toThrow();
  });

  it('requires exactly the consolidated runner permissions on the approved tables', () => {
    const editable = ['product_listings', 'product_images', 'product_attributes', 'product_compatibilities', 'products',
      'product_identifiers', 'product_brands', 'categories'];
    const motorcycles = ['motorcycle_brands', 'motorcycle_segments', 'motorcycle_models',
      'motorcycle_generations', 'motorcycle_variants'];
    const fixtures = [...editable, 'roles', 'permissions', 'users', 'role_permissions', 'audit_logs', 'auth_sessions', ...motorcycles];
    const tables = [...fixtures, 'sequelize_meta']
      .map(name => ({
        name, owner: target.migrator, kind: 'r', rls: false, excess: false,
        can_read: fixtures.includes(name) || name === 'sequelize_meta',
        timestamp_only: motorcycles.includes(name),
        can_insert: fixtures.includes(name), can_delete: fixtures.includes(name), can_update: editable.includes(name),
      }));
    checkInventory(tables, files, true, target.migrator);
    for (const name of [...editable.slice(0, 4), ...motorcycles]) {
      for (const flag of ['can_read', 'can_insert', 'can_delete', 'can_update', 'timestamp_only', 'excess'] as const) {
        const wrong = tables.map(row => name === row.name ? { ...row, [flag]: !row[flag] } : row);
        expect(() => checkInventory(wrong, files, true, target.migrator)).toThrow();
      }
    }
    tables[tables.length - 1].can_update = true;
    expect(() => checkInventory(tables, files, true, target.migrator)).toThrow();
  });

  it('validates the primary predicate, normalized key and FK behavior', () => {
    const indexes = [
      ['products_sku_key', 'products', 'sku'],
      ['products_slug_key', 'products', 'slug'],
      ['uq_products_sku_ci', 'products', 'upper((sku)::text)'],
      ['uq_product_identifier', 'product_identifiers', 'product_id,identifier_type,normalized_value'],
      ['uq_product_primary_identifier', 'product_identifiers', 'product_id,identifier_type', '(is_primary = true)'],
      ['product_listings_product_id_key', 'product_listings', 'product_id'],
      ['uq_product_primary_image', 'product_images', 'product_id', '((is_primary = true) AND (is_active = true))'],
      ['uq_product_attribute_key', 'product_attributes', 'product_id,attribute_key'],
      ['uq_product_fitment', 'product_compatibilities', 'product_id,variant_id,year_from,COALESCE(year_to, 9999)'],
    ].map(([name, table_name, columns, predicate]) => ({ name, table_name, columns, predicate }));
    const refs = [
      ['products','brand_id','product_brands','r'], ['products','category_id','categories','r'],
      ['product_identifiers','product_id','products','c'], ['categories','parent_id','categories','r'],
        ['product_listings','product_id','products','r'], ['product_images','product_id','products','c'],
        ['product_attributes','product_id','products','c'],
          ['product_compatibilities','product_id','products','c'],
          ['product_compatibilities','variant_id','motorcycle_variants','r'],
    ].map(([table_name, column_name, parent, action]) => ({
      table_name, column_name, parent, action, parent_column: 'id', kind: 'f', valid: true, on_update: 'c',
    }));
      const checks = ['chk_identifier_type', 'chk_category_parent', 'chk_product_type', 'chk_image_sort_order',
        'chk_attribute_sort_order', 'chk_listing_currency', 'chk_listing_prices', 'chk_listing_price_on_request',
          'chk_listing_status', 'chk_listing_publish', 'chk_listing_availability', 'chk_listing_sort_order',
          'chk_compatibility_years','chk_fitment_type','chk_verification_status','chk_compatibility_verified']
      .map(name => ({ name, valid: true, kind: 'c' }));
    checkConstraints(indexes, [...refs, ...checks]);
      expect(() => checkConstraints(indexes.slice(0, -1), [...refs, ...checks])).toThrow();
        expect(() => checkConstraints(indexes.filter(key => key.name !== 'uq_product_attribute_key'), [...refs, ...checks])).toThrow();
      expect(() => checkConstraints(indexes.map(index => index.name === 'uq_product_primary_image'
        ? { ...index, predicate: 'is_primary=true' } : index), [...refs, ...checks])).toThrow();
    expect(() => checkConstraints(indexes, [...refs.slice(1), ...checks])).toThrow();
    indexes[4].predicate = '(is_primary = false)';
    expect(() => checkConstraints(indexes, [...refs, ...checks])).toThrow();
  });

  it('preserves development and blocks reserved databases outside integration', () => {
    assertApplicationTarget({ NODE_ENV: 'development', DB_NAME: 'lsg_development', DB_PORT: '5432' });
    expect(() => assertApplicationTarget({ NODE_ENV: 'production', DB_NAME: 'lsg_development' })).toThrow();
    for (const DB_NAME of ['lsg-test', 'lsg_test', target.fallback, target.database]) {
      expect(() => assertApplicationTarget({ DB_NAME })).toThrow();
    }
  });

  it('accepts a clean migration target and checks the dedicated role', async () => {
    const migration = { ...env, DB_USER: target.migrator };
    expect(checkCli(['db:migrate', '--env', 'test'], migration)).toBe(true);
    expect(() => checkCli(['db:migrate', '--env', 'test'], env)).toThrow();
    testHooks(env).beforeConnect(config);
    const query = vi.fn().mockResolvedValueOnce({ rows: [
      { ...row, login: target.migrator, username: target.migrator, ddl: true },
    ] }).mockResolvedValueOnce({ rows: [] });
    await testHooks(migration, 'migrator').afterConnect({ query, end: vi.fn() });
    expect(query).toHaveBeenCalledTimes(2);
  });
  it.each(['--url', '--config', '--options-path', '--migrations-path', '--env', '--to'])(
    'blocks CLI overrides %s', flag => {
      expect(() => checkCli(['db:migrate', '--env', 'test', flag, 'alternate'],
        { ...env, DB_USER: target.migrator })).toThrow();
    });
  it.each(['db:seed:all', 'db:migrate:undo', 'db:drop', 'db:create'])(
    'blocks unsupported test command %s', command => {
      expect(() => checkCli([command, '--env', 'test'], { ...env, DB_USER: target.migrator })).toThrow();
    });
  it('rejects an empty runner schema, partial history and foreign tables', () => {
    expect(() => checkInventory([], [], true, target.migrator)).toThrow();
    expect(() => checkInventory([], files.slice(1), false, target.migrator)).toThrow();
    expect(() => checkInventory([{ name: 'unknown' }], [], false, target.migrator)).toThrow();
    expect(() => checkConstraints([], [])).toThrow();
  });
  it('closes a verified runner connection if the inventory is incomplete', async () => {
    const end = vi.fn();
    const query = vi.fn().mockResolvedValueOnce({ rows: [row] }).mockResolvedValueOnce({ rows: [] });
    await expect(testHooks(env).afterConnect({ query, end })).rejects.toThrow('history');
    expect(end).toHaveBeenCalledOnce();
  });
});
