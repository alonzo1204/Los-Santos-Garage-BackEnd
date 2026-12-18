import { randomUUID } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { DatabaseError, ForeignKeyConstraintError, Transaction, UniqueConstraintError } from 'sequelize';
import app from '../src/app';
import { env } from '../src/config/env';
import { sequelize } from '../src/config/database';
import {
  AuditLog, AuthSession, Category, initializeModels, Product, ProductBrand,
  ProductIdentifier, ProductListing, User,
} from '../src/database/models';
import { generateAccessToken } from '../src/modules/auth/utils/token.util';

initializeModels(sequelize);
const userId = randomUUID();
const sessionId = randomUUID();
const id = randomUUID();
const categoryId = randomUUID();
const brandId = randomUUID();
const identifierId = randomUUID();
const previousPrimaryId = randomUUID();
const root = env.API_PREFIX + '/admin/products';
const item = root + '/' + id;
const codes = item + '/identifiers';
const auth = 'Bearer ' + generateAccessToken(userId, sessionId);
const permissions: string[] = [];
const patch = (url: string) => request(app).patch(url).set('Authorization', auth);
const post = (url: string) => request(app).post(url).set('Authorization', auth);
const remove = (url: string) => request(app).delete(url).set('Authorization', auth);
const input = { name: 'Filter', categoryId, sku: ' abc-01 ' };
const code = { identifierType: 'OEM', value: ' ab- 12 ', isPrimary: true };

function setup() {
  vi.spyOn(ProductListing, 'findOne').mockResolvedValue(null);
  // Exercise Sequelize's managed transaction callback without acquiring a connection.
  const prototype = Transaction.prototype as Transaction & { prepareEnvironment(): Promise<void> };
  vi.spyOn(prototype, 'prepareEnvironment').mockResolvedValue(undefined);
  const commit = vi.spyOn(prototype, 'commit').mockResolvedValue(undefined);
  const rollback = vi.spyOn(prototype, 'rollback').mockResolvedValue(undefined);
  vi.spyOn(AuthSession, 'findOne').mockResolvedValue(AuthSession.build({ id: sessionId } as AuthSession));
  vi.spyOn(User, 'findOne').mockImplementation(async () => Object.assign(User.build({ id: userId } as User), {
    role: { id: randomUUID(), code: 'TEST', permissions: permissions.map(code => ({ code })) },
  }));
  const product = Product.build({ id, categoryId, brandId, isActive: true } as Product);
  const update = vi.spyOn(product, 'update').mockResolvedValue(product);
  const find = vi.spyOn(Product, 'findByPk').mockResolvedValue(product);
  const create = vi.spyOn(Product, 'create').mockResolvedValue(product);
  const brand = ProductBrand.build({ id: brandId, isActive: true } as ProductBrand);
  const category = Category.build({ id: categoryId, parentId: null, isActive: true } as Category);
  vi.spyOn(ProductBrand, 'findByPk').mockResolvedValue(brand);
  vi.spyOn(Category, 'findByPk').mockResolvedValue(category);
  const audit = vi.spyOn(AuditLog, 'create').mockResolvedValue(AuditLog.build());
  const identifier = ProductIdentifier.build({
    ...code, id: identifierId, productId: id, identifierType: 'OEM', normalizedValue: 'AB12',
  });
  const lookup = vi.spyOn(ProductIdentifier, 'findOne').mockResolvedValue(null);
  // Select the PostgreSQL RETURNING overload for the bulk update spy.
  const returningModel: {
    update(values: { isPrimary: boolean }, options: { returning: 'id'[], where: { productId: string } }):
      Promise<[number, ProductIdentifier[]]>;
  } = ProductIdentifier;
  const clear = vi.spyOn(returningModel, 'update').mockResolvedValue(
    [1, [ProductIdentifier.build({ id: previousPrimaryId } as ProductIdentifier)]]
  );
  const insert = vi.spyOn(ProductIdentifier, 'create').mockResolvedValue(identifier);
  return { product, brand, category, identifier, commit, rollback, audit, find, create,
    update, lookup, clear, insert };
}

let db: ReturnType<typeof setup>;
beforeEach(() => {
  permissions.length = 0;
  db = setup();
});
afterEach(() => vi.restoreAllMocks());

describe('Catalog authorization and integrity', () => {
  it('requires authentication and a live session', async () => {
    await request(app).delete(item).expect(401);
    vi.mocked(AuthSession.findOne).mockResolvedValue(null);
    await remove(item).expect(401);
    expect(db.find).not.toHaveBeenCalled();
  });

  it.each([true, false])('rejects isActive=%s in a general patch', async isActive => {
    permissions.push('products.update', 'products.delete');
    const res = await patch(item).send({ name: 'test', isActive }).expect(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
    expect(db.update).not.toHaveBeenCalled();
  });

  it('prevents update-only deactivation on both routes', async () => {
    permissions.push('products.update');
    await patch(item + '/status').send({ isActive: false }).expect(403);
    await remove(item).expect(403);
    await patch(item + '/status').send({ isActive: 'false' }).expect(400);
    expect(db.find).not.toHaveBeenCalled();
  });

  it('rejects read-only activation, edits and identifier writes', async () => {
    permissions.push('products.read');
    await patch(item + '/status').send({ isActive: true }).expect(403);
    await patch(item).send({ name: 'test' }).expect(403);
    await post(codes).send(code).expect(403);
    await remove(codes + '/' + identifierId).expect(403);
    expect(db.find).not.toHaveBeenCalled();
  });

  it('rejects invalid UUIDs and missing products without audit writes', async () => {
    permissions.push('products.delete');
    await remove(root + '/invalid').expect(400);
    db.find.mockResolvedValueOnce(null);
    await remove(item).expect(404);
    expect(db.audit).not.toHaveBeenCalled();
  });

  it.each(['PATCH', 'DELETE'])('permits delete-only deactivation via %s', async method => {
    permissions.push('products.delete');
    await patch(item + '/status').send({ isActive: true }).expect(403);
    await (method === 'DELETE' ? remove(item) : patch(item + '/status').send({ isActive: false })).expect(200);
    const tx = db.update.mock.calls[0][1]?.transaction;
    expect(tx).toBeInstanceOf(Transaction);
    expect(db.find).toHaveBeenCalledWith(id, { transaction: tx, lock: 'UPDATE' });
    expect(db.audit.mock.calls[0][0]).toMatchObject({
      userId, entityId: id, action: 'PRODUCT_DEACTIVATED',
    });
    expect(db.audit.mock.calls[0][1]?.transaction === tx).toBe(true);
    expect(db.commit).toHaveBeenCalledOnce();
  });

  it('rechecks active parents before reactivation', async () => {
    permissions.push('products.update');
    db.product.isActive = false;
    db.brand.isActive = false;
    const activate = () => patch(item + '/status').send({ isActive: true });
    expect((await activate().expect(409)).body.code).toBe('PRODUCT_BRAND_INACTIVE');
    db.brand.isActive = true;
    db.category.isActive = false;
    expect((await activate().expect(409)).body.code).toBe('CATEGORY_INACTIVE');
    expect(db.audit).not.toHaveBeenCalled();
    db.category.isActive = true;
    await activate().expect(200);
    expect(db.audit.mock.calls[0][0]?.action).toBe('PRODUCT_ACTIVATED');
  });

  it.each(['brands', 'categories'])('protects %s with active products', async resource => {
    permissions.push(resource === 'brands' ? 'products.update' : 'categories.manage');
    vi.spyOn(Product, 'findOne').mockResolvedValue(db.product);
    const url = root + '/' + resource + '/' + (resource === 'brands' ? brandId : categoryId);
    await patch(url).send({ isActive: false }).expect(409);
    await patch(url + '/status').send({ isActive: false }).expect(409);
  });

  it('normalizes SKU, derives slug and keeps notes out of the audit event', async () => {
    permissions.push('products.create', 'products.update');
    await post(root).send(input).expect(201);
    expect(db.create.mock.calls[0][0]).toMatchObject({ sku: 'ABC-01', slug: 'filter-abc-01' });
    await patch(item).send({ internalNotes: 'private sample' }).expect(200);
    expect(db.audit.mock.calls.map(call => call[0]?.action)).toEqual(['PRODUCT_CREATED', 'PRODUCT_UPDATED']);
    expect(JSON.stringify(db.audit.mock.calls[1][0])).not.toContain('private sample');
  });

  it.each(['sku', 'slug'])('maps unique %s violations to 409', async field => {
    permissions.push('products.create');
    db.create.mockRejectedValue(new UniqueConstraintError({ fields: { [field]: 'duplicate' } }));
    const res = await post(root).send(input).expect(409);
    expect(res.body.code).toBe('PRODUCT_ALREADY_EXISTS');
    expect(db.audit).not.toHaveBeenCalled();
  });

  it('handles missing references, FK violations and concurrency conflicts', async () => {
    permissions.push('products.create');
    vi.mocked(Category.findByPk).mockResolvedValueOnce(null);
    await post(root).send(input).expect(404);
    db.create.mockRejectedValueOnce(new ForeignKeyConstraintError({}));
    await post(root).send(input).expect(409);
    for (const code of ['40001', '40P01']) {
      db.create.mockRejectedValueOnce(new DatabaseError(Object.assign(new Error(), { code, sql: '' })));
      expect((await post(root).send(input).expect(409)).body.code).toBe('CONCURRENT_MODIFICATION');
    }
  });

  it('returns 413 for oversized JSON', async () => {
    await post(root).send({ name: 'x'.repeat(1024 * 1024) }).expect(413);
  });
});

describe('Identifier ownership, uniqueness and audit', () => {
  it('checks normalized uniqueness before clearing the primary', async () => {
    permissions.push('products.create');
    db.lookup.mockResolvedValue(db.identifier);
    await post(codes).send(code).expect(409);
    expect(db.lookup.mock.calls[0][0]?.where).toEqual({
      productId: id, identifierType: 'OEM', normalizedValue: 'AB12',
    });
    expect(db.clear).not.toHaveBeenCalled();
    expect(db.insert).not.toHaveBeenCalled();
  });

  it('locks the product and replaces only the primary of the same type in one transaction', async () => {
    permissions.push('products.create');
    await post(codes).send(code).expect(201);
    const transaction = db.insert.mock.calls[0][1]?.transaction;
    expect(transaction).toBeInstanceOf(Transaction);
    expect(db.find).toHaveBeenCalledWith(id, { attributes: ['id'], transaction, lock: 'UPDATE' });
    expect(db.clear).toHaveBeenCalledWith({ isPrimary: false }, {
      where: { productId: id, identifierType: 'OEM', isPrimary: true }, transaction, returning: ['id'],
    });
    expect(db.insert.mock.calls[0][0]?.normalizedValue).toBe('AB12');
    expect(db.audit.mock.calls[0][0]).toMatchObject({
      action: 'PRODUCT_IDENTIFIER_CREATED', entityId: identifierId, userId,
      metadata: expect.objectContaining({ previousPrimaryId }),
    });
    expect(db.audit.mock.calls[0][1]?.transaction === transaction).toBe(true);
  });

  it('maps concurrent identifier uniqueness violations to 409', async () => {
    permissions.push('products.create');
    db.insert.mockRejectedValue(new UniqueConstraintError({}));
    await post(codes).send(code).expect(409);
    expect(db.rollback).toHaveBeenCalledOnce();
  });

  it('scopes lookup to the parent on edit and deletion', async () => {
    permissions.push('products.update', 'products.delete');
    const url = codes + '/' + identifierId;
    await patch(url).send({ value: 'X2' }).expect(404);
    await remove(url).expect(404);
    for (const [options] of db.lookup.mock.calls) {
      expect(options?.where).toEqual({ id: identifierId, productId: id });
    }
    expect(db.audit).not.toHaveBeenCalled();
  });

  it('audits identifier edits and deletion', async () => {
    permissions.push('products.update', 'products.delete');
    const url = codes + '/' + identifierId;
    db.lookup.mockResolvedValueOnce(db.identifier).mockResolvedValueOnce(null).mockResolvedValueOnce(db.identifier);
    const update = vi.spyOn(db.identifier, 'update').mockResolvedValue(db.identifier);
    vi.spyOn(db.identifier, 'destroy').mockResolvedValue(undefined);
    await patch(url).send({ value: 'x- 2' }).expect(200);
    expect(update.mock.calls[0][0]).toMatchObject({ normalizedValue: 'X2' });
    await remove(url).expect(200);
    expect(db.audit.mock.calls.map(call => call[0]?.action)).toEqual([
      'PRODUCT_IDENTIFIER_UPDATED', 'PRODUCT_IDENTIFIER_DELETED',
    ]);
  });

  it.each([root, codes])('rolls back %s on audit failure', async url => {
    permissions.push('products.create');
    db.audit.mockRejectedValue(new Error('database details'));
    const response = await post(url).send(url === root ? input : code).expect(500);
    expect(response.body.code).toBe('AUDIT_WRITE_FAILED');
    expect(response.text).not.toContain('database details');
    expect(db.rollback).toHaveBeenCalledOnce();
    expect(db.commit).not.toHaveBeenCalled();
  });
});

describe('Category permissions', () => {
  const url = root + '/categories';
  it('denies all category operations to product-only administrators', async () => {
    permissions.push('products.read', 'products.create', 'products.update', 'products.delete');
    await request(app).get(url).set('Authorization', auth).expect(403);
    await request(app).get(url + '/tree').set('Authorization', auth).expect(403);
    await post(url).send({ name: 'Test' }).expect(403);
    await patch(url + '/' + categoryId).send({ name: 'Test' }).expect(403);
    await patch(url + '/' + categoryId + '/status').send({ isActive: false }).expect(403);
    expect(db.audit).not.toHaveBeenCalled();
  });
  it('allows only reads to category readers', async () => {
    permissions.push('categories.read');
    vi.spyOn(Category, 'findAll').mockResolvedValue([]);
    await request(app).get(url + '/tree').set('Authorization', auth).expect(200);
    await request(app).get(url + '/' + categoryId).set('Authorization', auth).expect(200);
    await post(url).send({ name: 'test' }).expect(403);
    await patch(url + '/' + categoryId).send({ name: 'Test' }).expect(403);
  });
  it('does not grant implicit reads or brand writes to category managers', async () => {
    permissions.push('categories.manage');
    await request(app).get(url).set('Authorization', auth).expect(403);
    await post(root + '/brands').send({ name: 'Test' }).expect(403);
  });
});

describe.each(['brands', 'categories'])('%s administrative audit', resource => {
  const brands = resource === 'brands';
  const entity = brands ? 'PRODUCT_BRAND' : 'CATEGORY';
  const url = root + '/' + resource;
  const refId = brands ? brandId : categoryId;
  const ref = url + '/' + refId;
  beforeEach(() => {
    permissions.push(...(brands ? ['products.create', 'products.update'] : ['categories.manage']));
    vi.spyOn(Product, 'findOne').mockResolvedValue(null);
    vi.spyOn(Category, 'count').mockResolvedValue(0);
    vi.spyOn(Category, 'create').mockResolvedValue(db.category);
    vi.spyOn(ProductBrand, 'create').mockResolvedValue(db.brand);
    vi.spyOn(db.brand, 'update').mockImplementation(async values => Object.assign(db.brand, values));
    vi.spyOn(db.category, 'update').mockImplementation(async values => Object.assign(db.category, values));
  });
  it('records creation, edits and transitions with request context', async () => {
    await post(url).set('User-Agent', 'test-client').send({ name: 'Test' }).expect(201);
    await patch(ref).send({ description: 'private sample' }).expect(200);
    await patch(ref + '/status').send({ isActive: false }).expect(200);
    await patch(ref + '/status').send({ isActive: false }).expect(200);
    await patch(ref).send({ isActive: true }).expect(200);
    expect(db.audit.mock.calls.map(([event]) => event?.action)).toEqual(
      ['CREATED', 'UPDATED', 'DEACTIVATED', 'ACTIVATED'].map(action => entity + '_' + action));
    expect(db.audit.mock.calls[0][0]).toMatchObject({
      userId, entity, entityId: refId, userAgent: 'test-client', ipAddress: expect.any(String),
    });
    expect(JSON.stringify(db.audit.mock.calls[1][0])).not.toContain('private sample');
    const create = brands ? ProductBrand.create : Category.create;
    expect(db.audit.mock.calls[0][1]?.transaction === vi.mocked(create).mock.calls[0][1]?.transaction).toBe(true);
    const update = brands ? db.brand.update : db.category.update;
    expect(db.audit.mock.calls[1][1]?.transaction === vi.mocked(update).mock.calls[0][1]?.transaction).toBe(true);
  });
  it('rolls back failed audit writes', async () => {
    db.audit.mockRejectedValue(new Error('simulated failure'));
    await post(url).send({ name: 'Test' }).expect(500);
    await patch(ref).send({ name: 'Updated' }).expect(500);
    expect(db.rollback).toHaveBeenCalledTimes(2);
    expect(db.commit).not.toHaveBeenCalled();
  });
});
