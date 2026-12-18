import { randomUUID } from 'node:crypto';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import request from 'supertest';
import { DatabaseError, Op, Transaction, UniqueConstraintError } from 'sequelize';
import app from '../src/app';
import { env } from '../src/config/env';
import { sequelize } from '../src/config/database';
import {
  AuditLog, AuthSession, Category, initializeModels, Product, ProductBrand, ProductListing, User,
} from '../src/database/models';
import { generateAccessToken } from '../src/modules/auth/utils/token.util';
import { createProductListingSchema } from '../src/modules/products/listings/product-listing.schema';

initializeModels(sequelize);
const userId = randomUUID();
const sessionId = randomUUID();
const productId = randomUUID();
const id = randomUUID();
const root = env.API_PREFIX + '/admin/products/listings';
const item = root + '/' + id;
const auth = 'Bearer ' + generateAccessToken(userId, sessionId);
const input = { productId, title: '  Filtro  ' };
const post = (data: object) => request(app).post(root).set('Authorization', auth).send(data);
const patch = (data: object) => request(app).patch(item).set('Authorization', auth).send(data);
const transition = (action: string) =>
  request(app).patch(item + '/status').set('Authorization', auth).send({ action });
let permissions: string[];

function setup() {
  const proto = Transaction.prototype as Transaction & { prepareEnvironment(): Promise<void> };
  vi.spyOn(proto, 'prepareEnvironment').mockResolvedValue(undefined);
  const rollback = vi.spyOn(proto, 'rollback').mockResolvedValue(undefined);
  const commit = vi.spyOn(proto, 'commit').mockResolvedValue(undefined);
  vi.spyOn(AuthSession, 'findOne').mockResolvedValue(AuthSession.build({ id: sessionId } as AuthSession));
  vi.spyOn(User, 'findOne').mockImplementation(async () => Object.assign(User.build({ id: userId } as User), {
    role: { id: randomUUID(), code: 'TEST', permissions: permissions.map(code => ({ code })) },
  }));
  const product = Product.build({ id: productId, isActive: true, brandId: randomUUID(), categoryId: randomUUID() } as Product);
  const brand = ProductBrand.build({ id: product.brandId, isActive: true } as ProductBrand);
  const category = Category.build({ id: product.categoryId, isActive: true } as Category);
  const findProduct = vi.spyOn(Product, 'findByPk').mockResolvedValue(product);
  vi.spyOn(ProductBrand, 'findByPk').mockResolvedValue(brand);
  vi.spyOn(Category, 'findByPk').mockResolvedValue(category);
  const listing = ProductListing.build({ ...input, id, title: 'Filtro', regularPrice: '10.00',
    salePrice: null, priceOnRequest: false, publishedAt: null });
  const find = vi.spyOn(ProductListing, 'findByPk').mockResolvedValue(listing);
  const insert = vi.spyOn(ProductListing, 'create').mockImplementation(async values => {
    if (!values || typeof values.productId !== 'string' || typeof values.title !== 'string') {
      throw new Error('Missing listing fields');
    }
    return ProductListing.build({ ...values, productId: values.productId, title: values.title });
  });
  const update = vi.spyOn(listing, 'update').mockImplementation(async values => {
    Object.assign(listing, values);
    return listing;
  });
  const audit = vi.spyOn(AuditLog, 'create').mockResolvedValue(AuditLog.build());
  return { product, brand, category, listing, insert, update, audit, find, findProduct, rollback, commit };
}
let db: ReturnType<typeof setup>;
beforeEach(() => {
  permissions = ['listings.read', 'listings.create', 'listings.update', 'listings.publish', 'listings.archive'];
  db = setup();
});
afterEach(() => vi.restoreAllMocks());

it.each(['0', '-1', '1.234', '1e3', '10000000000.00', '0.00', 1, 'NaN'])('rejects amount %s', regularPrice => {
  expect(createProductListingSchema.safeParse({ ...input, regularPrice }).success).toBe(false);
});

it('creates an unpriced draft and audits in the insert transaction', async () => {
  permissions = ['listings.create'];
  const res = await post(input).expect(201);
  expect(res.body.data).toMatchObject({ productId, title: 'Filtro', status: 'DRAFT', regularPrice: null,
    salePrice: null, currency: 'PEN', availability: 'ON_REQUEST', publishedAt: null });
  expect(db.audit.mock.calls[0][0]).toMatchObject({ action: 'PRODUCT_LISTING_CREATED', userId });
  expect(db.audit.mock.calls[0][1]?.transaction).toBe(db.insert.mock.calls[0][1]?.transaction);
  expect(db.commit).toHaveBeenCalledOnce();
});

it('preserves exact cents and normalizes the wire format', async () => {
  const max = await post({ ...input, regularPrice: '9999999999.99', salePrice: '9999999999.98' }).expect(201);
  expect(max.body.data.salePrice).toBe('9999999999.98');
  expect((await post({ ...input, regularPrice: '00001.1' }).expect(201)).body.data.regularPrice).toBe('1.10');
});

it.each([{ salePrice: '1' }, { regularPrice: '2', salePrice: '2.00' },
  { regularPrice: '2', priceOnRequest: true }, { title: ' ' }, { currency: 'EUR' },
  { status: 'PUBLISHED' }, { availability: 'INVALID' }, { sku: 'duplicate' }])('rejects invalid creation %j', async data => {
  await post({ ...input, ...data }).expect(400);
  expect(db.insert).not.toHaveBeenCalled();
});

it('rejects missing product, missing listing and simultaneous duplicate', async () => {
  db.findProduct.mockResolvedValueOnce(null);
  await post(input).expect(404);
  db.find.mockResolvedValueOnce(null);
  await request(app).get(item).set('Authorization', auth).expect(404);
  db.insert.mockRejectedValueOnce(new UniqueConstraintError({ fields: { product_id: productId } }));
  await post(input).expect(409);
  expect(db.audit).not.toHaveBeenCalled();
});

it.each([{}, { status: 'ARCHIVED' }, { publishedAt: null }, { productId }, { salePrice: '10' },
  { priceOnRequest: true }])('validates final PATCH state %j', async body => {
  await patch(body).expect(400);
  expect(db.update).not.toHaveBeenCalled();
});

it('compares against persisted promotion, audits once and skips equivalent edits', async () => {
  await patch({ salePrice: '9.9' }).expect(200);
  await patch({ regularPrice: '9' }).expect(400);
  await patch({ salePrice: '9.90' }).expect(200);
  expect(db.update).toHaveBeenCalledOnce();
  expect(db.audit.mock.calls[0][0]).toMatchObject({ action: 'PRODUCT_LISTING_PRICE_CHANGED' });
  await patch({ availability: 'PREORDER' }).expect(200);
  expect(db.audit.mock.calls[1][0]).toMatchObject({ action: 'PRODUCT_LISTING_AVAILABILITY_CHANGED' });
});

it('requires a price when published including on partial updates', async () => {
  db.listing.regularPrice = null;
  await transition('PUBLISH').expect(409);
  await patch({ priceOnRequest: true }).expect(200);
  await transition('PUBLISH').expect(200);
  await patch({ priceOnRequest: false }).expect(409);
  await patch({ priceOnRequest: false, regularPrice: '0.01' }).expect(200);
});

it.each(['product', 'brand', 'category'] as const)('blocks publication with inactive %s', async key => {
  db[key].isActive = false;
  await transition('PUBLISH').expect(409);
  expect(db.audit).not.toHaveBeenCalled();
});

it('publishes without a brand, clears timestamps and requires explicit restore', async () => {
  db.product.brandId = null;
  const published = await transition('PUBLISH').expect(200);
  expect(published.body.data.status).toBe('PUBLISHED');
  expect(Date.parse(published.body.data.publishedAt)).toBeGreaterThan(0);
  await transition('PUBLISH').expect(200);
  expect(db.audit).toHaveBeenCalledOnce();
  expect((await transition('UNPUBLISH').expect(200)).body.data.publishedAt).toBeNull();
  await transition('ARCHIVE').expect(200);
  await patch({ title: 'Changed' }).expect(409);
  await transition('PUBLISH').expect(409);
  await transition('UNPUBLISH').expect(409);
  expect((await transition('RESTORE').expect(200)).body.data.status).toBe('DRAFT');
  await transition('PUBLISH').expect(200);
  await transition('RESTORE').expect(409);
  expect((await transition('ARCHIVE').expect(200)).body.data.publishedAt).toBeNull();
  expect(db.audit.mock.calls.map(([entry]) => entry?.action)).toEqual([
    'PRODUCT_LISTING_PUBLISHED','PRODUCT_LISTING_UNPUBLISHED','PRODUCT_LISTING_ARCHIVED',
    'PRODUCT_LISTING_RESTORED','PRODUCT_LISTING_PUBLISHED','PRODUCT_LISTING_ARCHIVED',
  ]);
});

it('prevents deactivation of a published product under the product lock', async () => {
  permissions = ['products.delete'];
  db.listing.status = 'PUBLISHED';
  const lookup = vi.spyOn(ProductListing, 'findOne').mockResolvedValue(db.listing);
  await request(app).delete(env.API_PREFIX + '/admin/products/' + productId).set('Authorization', auth).expect(409);
  expect(lookup).toHaveBeenCalledWith(expect.objectContaining({ where: { productId, status: 'PUBLISHED' },
    transaction: db.findProduct.mock.calls[0][1]?.transaction }));
  expect(db.audit).not.toHaveBeenCalled();
});

it('shares the product-first lock order and the audit transaction on publication', async () => {
  await transition('PUBLISH').expect(200);
  const tx = db.findProduct.mock.calls[0][1]?.transaction;
  expect(tx).toBeInstanceOf(Transaction);
  expect(db.findProduct.mock.calls[0][1]?.lock).toBe(Transaction.LOCK.UPDATE);
  expect(db.findProduct.mock.invocationCallOrder[0]).toBeLessThan(db.find.mock.invocationCallOrder[1]);
  expect(db.find.mock.calls[1][1]).toMatchObject({ transaction: tx, lock: Transaction.LOCK.UPDATE });
  expect(db.update.mock.calls[0][1]?.transaction).toBe(tx);
  expect(db.audit.mock.calls[0][1]?.transaction).toBe(tx);
});

it('keeps the status contract strict and isolates catalog routes', async () => {
  for (const payload of [{ status: 'PUBLISHED' }, { action: 'PUBLISH', publishedAt: null }, { action: 'DELETE' }]) {
    await request(app).patch(item + '/status').set('Authorization', auth).send(payload).expect(400);
  }
  await request(app).get(root + '/invalid').set('Authorization', auth).expect(400);
  await request(app).get(root + '/identifiers').set('Authorization', auth).expect(400);
  expect(db.find).not.toHaveBeenCalled();
});

it('rejects publication if stored commercial fields are invalid', async () => {
  db.listing.title = ' ';
  await transition('PUBLISH').expect(400);
  expect(db.update).not.toHaveBeenCalled();
});

it('keeps one audit event for a combined price and availability edit', async () => {
  await patch({ availability: 'OUT_OF_STOCK', currency: 'USD', regularPrice: '9.50' }).expect(200);
  expect(db.audit).toHaveBeenCalledOnce();
  expect(db.audit.mock.calls[0][0]?.metadata).toMatchObject({
    fields: expect.arrayContaining(['currency', 'regularPrice', 'availability']),
  });
});

it('paginates with literal search, filters and a stable order', async () => {
  permissions = ['listings.read'];
  // The ungrouped overload returns a numeric count.
  const list = vi.spyOn(ProductListing, 'findAndCountAll').mockResolvedValue(
    { count: 3, rows: [db.listing] } as unknown as Awaited<ReturnType<typeof ProductListing.findAndCountAll>>
  );
  const res = await request(app).get(root).set('Authorization', auth).query({
    page: '2', limit: '2', search: 'abc%', productId, currency: 'USD', isFeatured: 'false',
    status: 'DRAFT', availability: 'LOW_STOCK', sortBy: 'title_asc',
  }).expect(200);
  expect(res.body.pagination).toMatchObject({ total: 3, page: 2, totalPages: 2 });
  const opts = list.mock.calls[0][0];
  expect(opts).toMatchObject({ offset: 2, limit: 2, order: [['title', 'ASC'], ['id', 'ASC']],
    where: { productId, currency: 'USD', isFeatured: false, status: 'DRAFT', availability: 'LOW_STOCK' } });
  expect(opts?.where).toMatchObject({ [Op.or]: ['title','$product.sku$','$product.name$'].map(
    key => ({ [key]: { [Op.iLike]: '%abc\\%%' } })) });
  await request(app).get(item).set('Authorization', auth).expect(200);
  for (const query of ['limit=101','sortBy=raw','isFeatured=1','unknown=x']) {
    await request(app).get(root + '?' + query).set('Authorization', auth).expect(400);
  }
});

it('rejects technical and legacy permissions, unauthenticated requests and physical deletion', async () => {
  permissions = ['products.update','products.read','listings.manage'];
  await request(app).get(root).expect(401);
  await request(app).get(item).set('Authorization', auth).expect(403);
  await post(input).expect(403);
  await patch({ title: 'Blocked' }).expect(403);
  await transition('PUBLISH').expect(403);
  await request(app).delete(item).set('Authorization', auth).expect(404);
});

it('separates edit, publish and archive permissions', async () => {
  permissions = ['listings.update'];
  await patch({ title: 'Updated' }).expect(200);
  await transition('PUBLISH').expect(403);
  permissions = ['listings.publish'];
  await transition('PUBLISH').expect(200);
  await transition('ARCHIVE').expect(403);
  await patch({ regularPrice: '20' }).expect(403);
  permissions = ['listings.archive'];
  await transition('ARCHIVE').expect(200);
  await transition('RESTORE').expect(200);
  await transition('PUBLISH').expect(403);
});

it.each(['create','edit','publish'])('rolls back %s on audit failure', async operation => {
  db.audit.mockRejectedValueOnce(new Error('private detail'));
  const res = await (operation === 'create' ? post(input) : operation === 'edit'
    ? patch({ title: 'Changed' }) : transition('PUBLISH')).expect(500);
  expect(res.body.code).toBe('AUDIT_WRITE_FAILED');
  expect(res.text).not.toContain('private detail');
  expect(db.rollback).toHaveBeenCalledOnce();
  expect(db.commit).not.toHaveBeenCalled();
});

it.each(['40001','40P01'])('reports concurrent database conflict %s', async code => {
  db.update.mockRejectedValueOnce(new DatabaseError(Object.assign(new Error(), { code, sql: '' })));
  const res = await transition('PUBLISH').expect(409);
  expect(res.body.code).toBe('CONCURRENT_MODIFICATION');
  expect(db.rollback).toHaveBeenCalledOnce();
});
