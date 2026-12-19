import { randomUUID } from 'node:crypto';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import request from 'supertest';
import { DatabaseError, Op, Transaction, UniqueConstraintError } from 'sequelize';
import app from '../src/app';
import { env } from '../src/config/env';
import { sequelize } from '../src/config/database';
import {
  AuditLog, AuthSession, initializeModels, Product, ProductCompatibility, User,
  MotorcycleBrand, MotorcycleGeneration, MotorcycleModel, MotorcycleSegment, MotorcycleVariant,
} from '../src/database/models';
import { generateAccessToken } from '../src/modules/auth/utils/token.util';
import { createProductCompatibilitySchema } from '../src/modules/products/compatibilities/product-compatibility.schema';

initializeModels(sequelize);
const productId = randomUUID();
const variantId = randomUUID();
const id = randomUUID();
const userId = randomUUID();
const sessionId = randomUUID();
const auth = 'Bearer ' + generateAccessToken(userId, sessionId);
const root = env.API_PREFIX + '/admin/products/' + productId + '/compatibilities';
const item = root + '/' + id;
const input = { variantId, yearFrom: 2020 };
const post = (body: object = input) => request(app).post(root).set('Authorization', auth).send(body);
const get = () => request(app).get(root).set('Authorization', auth);
const patch = (body: object, path = '') => request(app).patch(item + path).set('Authorization', auth).send(body);
const status = (isActive: boolean) => patch({ isActive }, '/status');
const verify = (verificationStatus = 'VERIFIED') => patch({ verificationStatus }, '/verification');
const remove = () => request(app).delete(item).set('Authorization', auth);
let permissions: string[];

function setup() {
  const proto = Transaction.prototype as Transaction & { prepareEnvironment(): Promise<void> };
  vi.spyOn(proto, 'prepareEnvironment').mockResolvedValue(undefined);
  const commit = vi.spyOn(proto, 'commit').mockResolvedValue(undefined);
  const rollback = vi.spyOn(proto, 'rollback').mockResolvedValue(undefined);
  vi.spyOn(AuthSession, 'findOne').mockResolvedValue(AuthSession.build({ id: sessionId } as AuthSession));
  vi.spyOn(User, 'findOne').mockImplementation(async () => Object.assign(User.build({ id: userId } as User), {
    role: { id: randomUUID(), code: 'TEST', permissions: permissions.map(code => ({ code })) },
  }));
  const audit = vi.spyOn(AuditLog, 'create').mockResolvedValue(AuditLog.build());
  const product = Product.build({ id: productId, isActive: true, compatibilityType: 'SPECIFIC' } as Product);
  const named = { name: 'Fixture', slug: 'fixture', isActive: true };
  const brand = MotorcycleBrand.build({ ...named, id: randomUUID() });
  const segment = MotorcycleSegment.build({ ...named, id: randomUUID() });
  const model = MotorcycleModel.build({ ...named, id: randomUUID(), brandId: brand.id, segmentId: segment.id });
  const generation = MotorcycleGeneration.build({ ...named, id: randomUUID(), modelId: model.id, yearFrom: 2016, yearTo: 2025 });
  const variant = MotorcycleVariant.build({ ...named, id: variantId, generationId: generation.id, yearFrom: 2018, yearTo: 2024 });
  const parent = vi.spyOn(Product, 'findByPk').mockResolvedValue(product);
  const findVariant = vi.spyOn(MotorcycleVariant, 'findByPk').mockResolvedValue(variant);
  vi.spyOn(MotorcycleGeneration, 'findByPk').mockResolvedValue(generation);
  vi.spyOn(MotorcycleModel, 'findByPk').mockResolvedValue(model);
  vi.spyOn(MotorcycleBrand, 'findByPk').mockResolvedValue(brand);
  vi.spyOn(MotorcycleSegment, 'findByPk').mockResolvedValue(segment);
  const row = ProductCompatibility.build({ ...input, productId, id, yearTo: 2023, isActive: true, fitmentType: 'DIRECT',
    verificationStatus: 'PENDING', verifiedAt: null, notes: null, sourceReference: null }, { isNewRecord: false, raw: true });
  const find = vi.spyOn(ProductCompatibility, 'findOne').mockImplementation(async options =>
    options?.attributes ? null : row);
  const save = vi.spyOn(ProductCompatibility.prototype, 'save').mockImplementation(async function (this: ProductCompatibility) {
    for (const key of this.changed() || []) this.changed(key as keyof ProductCompatibility, false);
    return this;
  });
  const destroy = vi.spyOn(ProductCompatibility.prototype, 'destroy').mockResolvedValue(undefined);
  return { parent, product, audit, row, find, save, destroy, findVariant, variant, generation, model, brand, segment, commit, rollback };
}

let db: ReturnType<typeof setup>;
beforeEach(() => {
  permissions = ['products.read', 'products.create', 'products.update', 'products.delete', 'motorcycles.manage'];
  db = setup();
});
afterEach(() => vi.restoreAllMocks());

it.each([{ yearFrom: 1884 }, { yearTo: 2101 }, { yearTo: 2019 }, { yearFrom: '2020' }, { variantId: 'x' },
  { verificationStatus: 'VERIFIED' }, { verifiedAt: null }, { productId }, { fitmentType: 'ANY' },
  { sourceReference: 'x'.repeat(2001) }, { notes: 'x'.repeat(5001) }])('rejects invalid create %#', data => {
  expect(createProductCompatibilitySchema.safeParse({ ...input, ...data }).success).toBe(false);
});

it('creates an open, direct, pending fitment under product and hierarchy locks', async () => {
  const result = await post().expect(201);
  expect(result.body.data).toMatchObject({ productId, variantId, yearTo: null, fitmentType: 'DIRECT',
    verificationStatus: 'PENDING', verifiedAt: null, isActive: true });
  expect(db.parent.mock.invocationCallOrder[0]).toBeLessThan(db.findVariant.mock.invocationCallOrder[0]);
  expect(db.parent.mock.calls[0][1]?.lock).toBe(Transaction.LOCK.UPDATE);
  expect(db.findVariant.mock.calls[0][1]?.lock).toBe(Transaction.LOCK.SHARE);
  expect(db.save.mock.calls[0][0]?.transaction).toBe(db.audit.mock.calls[0][1]?.transaction);
  expect(db.commit).toHaveBeenCalledOnce();
});

it('accepts a single model year and optional segment', async () => {
  db.model.segmentId = null;
  const res = await post({ ...input, yearTo: 2020, fitmentType: 'REQUIRES_MODIFICATION' }).expect(201);
  expect(res.body.data.fitmentType).toBe('REQUIRES_MODIFICATION');
});

it('requires existing product and variant', async () => {
  db.parent.mockResolvedValueOnce(null);
  await post().expect(404);
  db.findVariant.mockResolvedValueOnce(null);
  await post().expect(404);
  expect(db.save).not.toHaveBeenCalled();
});

it.each(['variant','generation','model','brand','segment'] as const)('blocks inactive %s and preserves history', async key => {
  db[key].isActive = false;
  await post().expect(409);
  await verify().expect(409);
  await status(false).expect(200);
  await status(true).expect(409);
  expect(db.destroy).not.toHaveBeenCalled();
});

it.each([{ yearFrom: 2017 }, { yearFrom: 2025 }, { yearTo: 2025 }])('checks variant bounds %j', async changes => {
  await post({ ...input, ...changes }).expect(400);
  expect(db.audit).not.toHaveBeenCalled();
});

it('checks effective generation bounds and combined PATCH state', async () => {
  db.generation.yearTo = 2022;
  await post({ ...input, yearTo: 2023 }).expect(400);
  await patch({ yearFrom: 2024 }).expect(400);
  expect(db.save).not.toHaveBeenCalled();
});

it.each([{}, { isActive: false }, { verificationStatus: 'REJECTED' }, { verifiedAt: null }, { variantId }, { productId }])
('prevents general PATCH overrides %j', async changes => {
  await patch(changes).expect(400);
  expect(db.parent).not.toHaveBeenCalled();
});

it('does not infer a product type or verify unresolved products', async () => {
  db.product.compatibilityType = 'UNIVERSAL';
  await post().expect(409);
  await verify().expect(409);
  db.product.compatibilityType = 'UNVERIFIED';
  await post().expect(201);
  await verify().expect(409);
  expect(db.product.compatibilityType).toBe('UNVERIFIED');
});

it('rejects verification on an inactive product or fitment', async () => {
  db.product.isActive = false;
  await verify().expect(409);
  db.product.isActive = true;
  db.row.set({ isActive: false, verificationStatus: 'PENDING' });
  await verify().expect(409);
});

it('sets verification time once, rejects and reopens without retaining the timestamp', async () => {
  const verified = await verify().expect(200);
  const time = verified.body.data.verifiedAt;
  expect(Date.parse(time)).toBeGreaterThan(0);
  expect((await verify().expect(200)).body.data.verifiedAt).toBe(time);
  expect(db.audit).toHaveBeenCalledOnce();
  expect((await verify('REJECTED').expect(200)).body.data.verifiedAt).toBeNull();
  await verify('PENDING').expect(200);
  expect(db.row.verificationStatus).toBe('PENDING');
  await patch({ verificationStatus: 'VERIFIED', verifiedAt: null }, '/verification').expect(400);
});

it.each([{ yearFrom: 2021 }, { yearTo: null }, { fitmentType: 'REQUIRES_MODIFICATION' }, { sourceReference: 'manual' }])
('invalidates technical change %j but retains notes-only verification', async changes => {
  await verify().expect(200);
  await patch({ notes: 'Internal only' }).expect(200);
  expect(db.row.verificationStatus).toBe('VERIFIED');
  const edited = await patch(changes).expect(200);
  expect(edited.body.data).toMatchObject({ verificationStatus: 'PENDING', verifiedAt: null });
  expect(JSON.stringify(db.audit.mock.calls.map(([e]) => e?.metadata))).not.toContain('Internal only');
});

it('blocks only conflicting active verified overlaps', async () => {
  db.find.mockResolvedValueOnce(db.row).mockResolvedValueOnce(db.row);
  await verify().expect(409);
  expect(db.find.mock.calls[1][0]?.where).toMatchObject({
    productId, variantId, verificationStatus: 'VERIFIED', isActive: true,
    fitmentType: { [Op.ne]: 'DIRECT' }, yearFrom: { [Op.lte]: 2023 },
    [Op.or]: [{ yearTo: null }, { yearTo: { [Op.gte]: 2020 } }],
  });
  expect(db.save).not.toHaveBeenCalled();
});

it('paginates with joined parents and deterministic ordering', async () => {
  const list = vi.spyOn(ProductCompatibility,'findAndCountAll').mockResolvedValue(
    { rows: [db.row], count: 4 } as unknown as Awaited<ReturnType<typeof ProductCompatibility.findAndCountAll>>);
  const result = await get().query({ variantId, isActive: 'false', fitmentType: 'DIRECT',
    verificationStatus: 'PENDING', page: 2, limit: 2 }).expect(200);
  expect(result.body.pagination).toMatchObject({ total: 4, page: 2, totalPages: 2 });
  expect(list.mock.calls[0][0]).toMatchObject({ where: { productId, variantId, isActive: false,
    verificationStatus: 'PENDING', fitmentType: 'DIRECT' }, limit: 2, offset: 2,
    order: [['variantId','ASC'],['yearFrom','ASC'],['id','ASC']],
    include: [{ as: 'variant', include: [{ as: 'generation', include: [{ as: 'motorcycleModel',
      include: [{ as: 'brand' }, { as: 'segment' }] }] }] }] });
  expect(db.findVariant).not.toHaveBeenCalled();
  for (const q of ['limit=101','unknown=y','isActive=yes','verificationStatus=FAKE']) await get().query(q).expect(400);
});

it('scopes all mutations to the product and compatibility pair', async () => {
  db.find.mockResolvedValue(null);
  await patch({ notes: 'A' }).expect(404);
  await verify().expect(404);
  await status(false).expect(404);
  await remove().expect(404);
  for (const [options] of db.find.mock.calls) expect(options?.where).toEqual({ productId, id });
  expect(db.audit).not.toHaveBeenCalled();
});

it('deactivates idempotently, reactivates and deletes explicitly', async () => {
  await status(false).expect(200);
  await status(false).expect(200);
  expect(db.audit).toHaveBeenCalledOnce();
  await status(true).expect(200);
  await remove().expect(200);
  expect(db.destroy).toHaveBeenCalledOnce();
  expect(db.audit.mock.calls[2][0]?.action).toBe('PRODUCT_COMPATIBILITY_DELETED');
});

it('requires both update and motorcycle management to verify', async () => {
  await request(app).get(root).expect(401);
  permissions = ['listings.manage', 'listings.publish'];
  await get().expect(403);
  await post().expect(403);
  permissions = ['products.update'];
  await status(false).expect(403);
  await remove().expect(403);
  await verify().expect(403);
  permissions = ['motorcycles.manage'];
  await verify('REJECTED').expect(403);
  permissions.push('products.update');
  await verify().expect(200);
});

it.each(['create','edit','status','verify','delete'])('rolls back failed audit during %s', async operation => {
  db.audit.mockRejectedValue(new Error('sensitive detail'));
  const res = await (operation === 'create' ? post() : operation === 'edit' ? patch({ notes: 'a' })
    : operation === 'status' ? status(false) : operation === 'verify' ? verify() : remove()).expect(500);
  expect(res.body.code).toBe('AUDIT_WRITE_FAILED');
  expect(res.text).not.toContain('sensitive detail');
  expect(db.rollback).toHaveBeenCalledOnce();
  expect(db.commit).not.toHaveBeenCalled();
});

it('maps duplicate and concurrent SQL errors to conflicts', async () => {
  db.save.mockRejectedValueOnce(new UniqueConstraintError({}));
  await post().expect(409);
  db.save.mockRejectedValueOnce(new DatabaseError(Object.assign(new Error(), { code: '40001', sql: '' })));
  expect((await verify().expect(409)).body.code).toBe('CONCURRENT_MODIFICATION');
  expect(db.rollback).toHaveBeenCalledTimes(2);
});
