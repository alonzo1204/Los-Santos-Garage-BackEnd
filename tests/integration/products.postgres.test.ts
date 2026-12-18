import { randomBytes, randomUUID } from 'node:crypto';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { ForeignKeyConstraintError, QueryTypes, UniqueConstraintError } from 'sequelize';
import request from 'supertest';
import app from '../../src/app';
import { env } from '../../src/config/env';
import { sequelize } from '../../src/config/database';
import { PERMISSIONS } from '../../src/shared/constants/permissions';
import { generateAccessToken } from '../../src/modules/auth/utils/token.util';
import {
  initializeModels, AuditLog, Role, Permission, RolePermission, User, AuthSession,
  Product, ProductBrand, Category, ProductIdentifier,
} from '../../src/database/models';

const roleId = randomUUID();
const userId = randomUUID();
const sessionId = randomUUID();
const brandIds: string[] = [];
const categoryIds: string[] = [];
const createdPermissions: string[] = [];
let ready = false;
const root = env.API_PREFIX + '/admin/products';
const headers = () => ({ Authorization: 'Bearer ' + generateAccessToken(userId, sessionId) });
const patch = (path: string, data: object) => request(app).patch(root + path).set(headers()).send(data);
const post = (path: string, data: object) => request(app).post(root + path).set(headers()).send(data);

beforeAll(async () => {
  if (env.NODE_ENV !== 'test' || env.DB_TEST_NAME !== 'lsg-test' ||
      process.env.LSG_ALLOW_TEST_DB !== 'lsg-test') throw new Error('Persistent tests blocked');
  initializeModels(sequelize);
  // The connection hooks check every physical connection before it enters the pool.
  await sequelize.authenticate();
  const required = Object.values(sequelize.models).map(model => model.tableName);
  const allowed = new Set([...required, 'sequelize_meta', 'sequelize_data']);
  const tables = await sequelize.query<{ name: string }>(
    "SELECT relname AS name FROM pg_catalog.pg_class WHERE relnamespace = 'public'::regnamespace AND relkind IN ('r','p')",
    { type: QueryTypes.SELECT }
  );
  if (tables.some(table => !allowed.has(table.name))) throw new Error('Unrecognized tables in test database');
  for (const name of required) {
    if (!tables.some(table => table.name === name)) throw new Error('Missing test table: ' + name);
  }
  await sequelize.transaction(async transaction => {
    await Role.create({ id: roleId, code: roleId, name: roleId }, { transaction });
    for (const code of [PERMISSIONS.PRODUCTS_CREATE, PERMISSIONS.PRODUCTS_UPDATE,
      PERMISSIONS.PRODUCTS_DELETE, PERMISSIONS.CATEGORIES_MANAGE]) {
      let permission = await Permission.findOne({ where: { code }, transaction });
      if (!permission) {
        permission = await Permission.create({ code, module: code.split('.')[0], name: code }, { transaction });
        createdPermissions.push(permission.id);
      }
      await RolePermission.create({ roleId, permissionId: permission.id }, { transaction });
    }
    await User.create({
      id: userId, roleId, firstName: 'Test', lastName: 'Fixture',
      email: userId + '@example.invalid', passwordHash: randomBytes(32).toString('hex'),
    }, { transaction });
    await AuthSession.create({
      id: sessionId, userId, tokenHash: randomBytes(32).toString('hex'),
      expiresAt: new Date(Date.now() + 600000),
    }, { transaction });
  });
  ready = true;
});

afterAll(async () => {
  try {
    if (!ready) return;
    await sequelize.transaction(async transaction => {
      await AuditLog.destroy({ where: { userId }, transaction });
      // Each category was created by this suite with a fresh UUID.
      if (categoryIds.length) {
        await Product.destroy({ where: { categoryId: categoryIds }, transaction });
        await Category.destroy({ where: { id: categoryIds }, transaction });
      }
      if (brandIds.length) await ProductBrand.destroy({ where: { id: brandIds }, transaction });
      await AuthSession.destroy({ where: { id: sessionId }, transaction });
      await User.destroy({ where: { id: userId }, transaction });
      await RolePermission.destroy({ where: { roleId }, transaction });
      await Role.destroy({ where: { id: roleId }, transaction });
      if (createdPermissions.length) {
        await Permission.destroy({ where: { id: createdPermissions }, transaction });
      }
    });
  } finally {
    await sequelize.close();
  }
});

async function fixture() {
  const brand = await ProductBrand.create({ name: randomUUID(), slug: randomUUID() });
  brandIds.push(brand.id);
  const category = await Category.create({ name: randomUUID(), slug: randomUUID() });
  categoryIds.push(category.id);
  return { brandId: brand.id, categoryId: category.id, name: 'Test', sku: randomUUID().toUpperCase() };
}

async function product() {
  return Product.create({ ...await fixture(), slug: randomUUID() });
}

it('enforces case-insensitive SKU, unique slug and foreign keys in PostgreSQL', async () => {
  const input = await fixture();
  const slug = randomUUID();
  await Product.create({ ...input, slug });
  await expect(Product.create({ ...input, sku: input.sku.toLowerCase(), slug: randomUUID() }))
    .rejects.toBeInstanceOf(UniqueConstraintError);
  await expect(Product.create({ ...input, sku: randomUUID(), slug }))
    .rejects.toBeInstanceOf(UniqueConstraintError);
  for (const field of ['brandId', 'categoryId']) {
    await expect(Product.create({ ...input, [field]: randomUUID(), sku: randomUUID(), slug: randomUUID() }))
      .rejects.toBeInstanceOf(ForeignKeyConstraintError);
  }
  await expect(ProductIdentifier.create({
    productId: randomUUID(), identifierType: 'OEM', value: 'X', normalizedValue: 'X',
  })).rejects.toBeInstanceOf(ForeignKeyConstraintError);
  await post('', input).expect(409);
});

// Hold the first transaction until the second owns a separate pool connection.
async function race(first: request.Test, second: request.Test) {
  const transactions = new Set<unknown>();
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  let expired = false;
  const timeout = setTimeout(() => { expired = true; release(); }, 5000);
  let overlapped = false;
  sequelize.addHook('beforeQuery', 'fixtureBarrier', async options => {
    if (!options.transaction || transactions.size >= 2) return;
    transactions.add(options.transaction);
    if (transactions.size === 2) {
      overlapped = !expired;
      release();
    }
    await gate;
  });
  try {
    const results = await Promise.all([first, second]);
    expect(overlapped).toBe(true);
    return results;
  } finally {
    clearTimeout(timeout);
    release();
    sequelize.removeHook('beforeQuery', 'fixtureBarrier');
  }
}

it('rejects normalized duplicates and serializes concurrent promotions by product and type', async () => {
  const { id: productId } = await product();
  const path = '/' + productId + '/identifiers';
  const create = (value: string) => post(path, { identifierType: 'OEM', value });
  const a = await create('ab-12').expect(201);
  await create('AB 12').expect(409);
  const b = await create('B2').expect(201);
  await post(path, { identifierType: 'MPN', value: 'AB12', isPrimary: true }).expect(201);
  const promote = (id: string) => patch(path + '/' + id, { isPrimary: true });
  const responses = await race(promote(a.body.data.id), promote(b.body.data.id));
  expect(responses.map(r => r.status)).toEqual([200, 200]);
  const where = { productId, isPrimary: true };
  expect(await ProductIdentifier.count({ where: { ...where, identifierType: 'OEM' } })).toBe(1);
  expect(await ProductIdentifier.count({ where: { ...where, identifierType: 'MPN' } })).toBe(1);
});

for (const resource of ['brands', 'categories']) {
  it.each(['create', 'reactivate'])('protects ' + resource + ' during concurrent %s', async operation => {
    const input = await fixture();
    const brands = resource === 'brands';
    const id = brands ? input.brandId : input.categoryId;
    const draft = operation === 'reactivate'
      ? await Product.create({ ...input, isActive: false, slug: randomUUID() }) : null;
    const write = draft ? patch('/' + draft.id + '/status', { isActive: true }) : post('', input);
    const results = await race(write, patch('/' + resource + '/' + id + '/status', { isActive: false }));
    expect(results.filter(r => r.status === 409)).toHaveLength(1);
    expect(results.some(r => [200, 201].includes(r.status))).toBe(true);
    const parent = brands ? await ProductBrand.findByPk(id) : await Category.findByPk(id);
    const active = await Product.count({ where: { categoryId: input.categoryId, isActive: true } });
    expect(parent?.isActive).toBe(active === 1);
  });
}

it('returns HTTP 409 when serializable product edits share an old snapshot', async () => {
  const { id } = await product();
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  const timeout = setTimeout(release, 5000);
  let snapshots = 0;
  Product.addHook('beforeFind', 'snapshotBarrier', async options => {
    if (!options.lock || !options.transaction) return;
    await sequelize.query('SELECT id FROM products WHERE id = $1', {
      bind: [id], transaction: options.transaction,
    });
    if (++snapshots === 2) release();
    await gate;
  });
  try {
    const responses = await Promise.all(['First', 'Second'].map(name => patch('/' + id, { name })));
    expect(snapshots).toBe(2);
    expect(responses.map(r => r.status).sort()).toEqual([200, 409]);
    expect(responses.find(r => r.status === 409)?.body.code).toBe('CONCURRENT_MODIFICATION');
  } finally {
    clearTimeout(timeout);
    release();
    Product.removeHook('beforeFind', 'snapshotBarrier');
  }
});

it('rolls back edits, primary replacement and deletion when audit persistence fails', async () => {
  const { id, name } = await product();
  const path = '/' + id + '/identifiers';
  const primary = await post(path, { identifierType: 'OEM', value: 'X', isPrimary: true }).expect(201);
  const other = await post(path, { identifierType: 'OEM', value: 'Y' }).expect(201);
  const url = root + path + '/' + primary.body.data.id;
  const remove = () => request(app).delete(url).set(headers());
  const count = () => AuditLog.count({ where: { userId } });
  const before = await count();
  AuditLog.addHook('beforeCreate', 'auditFailure', () => { throw new Error('Injected failure'); });
  try {
    await patch('/' + id, { name: 'Changed' }).expect(500);
    await patch(path + '/' + other.body.data.id, { isPrimary: true }).expect(500);
    await remove().expect(500);
  } finally {
    AuditLog.removeHook('beforeCreate', 'auditFailure');
  }
  expect((await Product.findByPk(id))?.name).toBe(name);
  expect((await ProductIdentifier.findByPk(primary.body.data.id))?.isPrimary).toBe(true);
  expect((await ProductIdentifier.findByPk(other.body.data.id))?.isPrimary).toBe(false);
  expect(await count()).toBe(before);
  await remove().expect(200);
  expect(await ProductIdentifier.findByPk(primary.body.data.id)).toBeNull();
  expect((await ProductIdentifier.findByPk(other.body.data.id))?.isPrimary).toBe(false);
  expect(await count()).toBe(before + 1);
});
