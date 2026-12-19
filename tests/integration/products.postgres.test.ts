import { randomBytes, randomUUID } from 'node:crypto';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { ForeignKeyConstraintError, UniqueConstraintError, type Model, type ModelStatic } from 'sequelize';
import { beginRun, endRun, independent, reader, runId } from './fixtures';
import { requireTarget } from '../../src/config/test-target.cjs';
import request from 'supertest';
import app from '../../src/app';
import { env } from '../../src/config/env';
import { sequelize } from '../../src/config/database';
import { PERMISSIONS } from '../../src/shared/constants/permissions';
import { generateAccessToken } from '../../src/modules/auth/utils/token.util';
import {
  initializeModels, AuditLog, Role, Permission, RolePermission, User, AuthSession,
  Product, ProductBrand, Category, ProductIdentifier, ProductListing, ProductImage, ProductAttribute,
  ProductCompatibility, MotorcycleBrand, MotorcycleSegment, MotorcycleModel, MotorcycleGeneration, MotorcycleVariant,
} from '../../src/database/models';

const roleId = runId;
const userId = randomUUID();
const sessionId = randomUUID();
const root = env.API_PREFIX + '/admin/products';
const headers = () => ({ Authorization: 'Bearer ' + generateAccessToken(userId, sessionId) });
const patch = (path: string, data: object) => request(app).patch(root + path).set(headers()).send(data);
const post = (path: string, data: object) => request(app).post(root + path).set(headers()).send(data);

beforeAll(async () => {
  requireTarget(process.env, 'runner');
  initializeModels(sequelize);
  await beginRun();
  await sequelize.transaction(async transaction => {
    await Role.create({ id: roleId, code: roleId, name: roleId }, { transaction });
    for (const code of [PERMISSIONS.PRODUCTS_CREATE, PERMISSIONS.PRODUCTS_UPDATE,
      PERMISSIONS.PRODUCTS_DELETE, PERMISSIONS.PRODUCTS_READ, PERMISSIONS.CATEGORIES_MANAGE,
      PERMISSIONS.LISTINGS_READ, PERMISSIONS.LISTINGS_CREATE, PERMISSIONS.LISTINGS_UPDATE,
      PERMISSIONS.LISTINGS_PUBLISH, PERMISSIONS.LISTINGS_ARCHIVE, PERMISSIONS.MOTORCYCLES_MANAGE]) {
      const permission = await Permission.create({ code, module: code.split('.')[0], name: code }, { transaction });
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
});

afterAll(async () => {
  try {
    await endRun();
  } finally {
    await sequelize.close();
  }
});

async function fixture() {
  const brand = await ProductBrand.create({ name: randomUUID(), slug: randomUUID() });
  const category = await Category.create({ name: randomUUID(), slug: randomUUID() });
  return { brandId: brand.id, categoryId: category.id, name: 'Test', sku: randomUUID().toUpperCase() };
}

const publicRoot = env.API_PREFIX + '/public/products';
const browse = (suffix = '') => request(app).get(publicRoot + suffix);
async function publishFixture(productId: string) {
  return ProductListing.create({ productId, title: randomUUID(), status: 'PUBLISHED', publishedAt: new Date(),
    currency: 'PEN', regularPrice: '120.50', salePrice: '99.90', availability: 'OUT_OF_STOCK', isFeatured: true });
}

it('enforces public visibility on every product surface and strips private data', async () => {
  const p = await product();
  const path = '/' + p.slug;
  await p.update({ internalNotes: 'hidden-note' });
  await browse(path).expect(404);
  const listing = await publishFixture(p.id);
  await ProductImage.create({ productId: p.id, ...imageInput });
  await ProductImage.create({ productId: p.id, url: 'https://example.invalid/hidden.jpg', isActive: false });
  await ProductAttribute.create({ productId: p.id, ...attributeInput, attributeKey: 'hidden' });
  await ProductAttribute.create({ productId: p.id, ...attributeInput, attributeKey: 'pitch', isPublic: true });
  const detail = (await browse(path).expect(200)).body.data;
  expect(detail.images).toHaveLength(1);
  expect(detail.image.url).toBe(imageInput.url);
  expect(detail.attributes).toHaveLength(1);
  expect(JSON.stringify(detail)).not.toMatch(/hidden|internalNotes|storagePath|products\/test/);
  const category = await Category.findByPk(p.categoryId, { rejectOnEmpty: true });
  const brand = await ProductBrand.findByPk(p.brandId!, { rejectOnEmpty: true });
  for (const parent of [category, brand, p]) {
    parent.isActive = false;
    await parent.save();
    await browse(path).expect(404);
    await browse(path + '/related').expect(404);
    await browse(path + '/compatibilities').expect(404);
    expect((await browse('/featured').query({ categoryId: p.categoryId })).body.data).toEqual([]);
    parent.isActive = true;
    await parent.save();
  }
  for (const status of ['DRAFT', 'ARCHIVED'] as const) {
    await listing.update({ status, publishedAt: null });
    await browse(path).expect(404);
  }
});

it('filters public prices and identifiers without duplicating pages or comparing currencies', async () => {
  const p = await product();
  await publishFixture(p.id);
  const sibling = await Product.create({ ...await fixture(), categoryId: p.categoryId, slug: randomUUID() });
  const listing = await publishFixture(sibling.id);
  await listing.update({ regularPrice: null, salePrice: null, priceOnRequest: true });
  const value = randomUUID();
  for (const identifierType of ['OEM', 'MPN'] as const) {
    await ProductIdentifier.create({ productId: p.id, identifierType, value, normalizedValue: value.replaceAll('-', '').toUpperCase() });
  }
  const filter = { categoryId: p.categoryId, currency: 'PEN', limit: 1, sortBy: 'price_desc' };
  for (const search of [value, p.sku, sibling.sku]) {
    expect((await browse().query({ ...filter, search }).expect(200)).body.pagination.total).toBe(1);
  }
  const first = (await browse().query(filter).expect(200)).body;
  expect(first.pagination.total).toBe(2);
  expect(first.data[0]).toMatchObject({ id: p.id, effectivePrice: '99.90', availability: 'OUT_OF_STOCK' });
  expect((await browse().query({ ...filter, page: 2 })).body.data[0]).toMatchObject({ id: sibling.id, effectivePrice: null });
  const empty = (await browse().query({ ...filter, page: 3 }).expect(200)).body;
  expect(empty).toMatchObject({ data: [], pagination: { total: 2, totalPages: 2 } });
  expect((await browse().query({ ...filter, currency: 'USD' })).body.pagination.total).toBe(0);
  expect((await browse().query({ ...filter, maxPrice: '99.89' })).body.pagination.total).toBe(0);
  expect((await browse('/' + p.slug + '/related')).body.data.map((r: Product) => r.id)).toEqual([sibling.id]);
  for (const facet of ['/brands', '/categories']) await browse(facet).expect(200);
});

it('intersects motorcycle years and returns one product across multiple verified ranges', async () => {
  const { productId, input } = await fitmentFixture();
  const p = await Product.findByPk(productId, { rejectOnEmpty: true });
  await publishFixture(productId);
  const query = { variantId: input.variantId, year: 2021 };
  for (const yearFrom of [2018, 2019]) {
    const fit = await ProductCompatibility.create({ ...input, productId, yearFrom, notes: 'hidden' });
    if (yearFrom === 2018) expect((await browse().query(query)).body.pagination.total).toBe(0);
    await fit.update({ verificationStatus: 'VERIFIED', verifiedAt: new Date() });
  }
  const page = (await browse().query(query).expect(200)).body;
  expect(page.pagination.total).toBe(1);
  expect(page.data[0].match).toEqual({ kind: 'VERIFIED', fitmentTypes: ['DIRECT'] });
  const path = '/' + p.slug + '/compatibilities';
  const fits = (await browse(path).query(query).expect(200)).body.data;
  expect(fits).toHaveLength(2);
  expect(fits[0].yearTo).toBe(2024);
  expect(JSON.stringify(fits)).not.toContain('hidden');
  expect((await browse(path).query({ year: 2025 })).body.data).toEqual([]);
  await browse().query({ ...query, generationId: randomUUID() }).expect(400);
  await p.update({ compatibilityType: 'UNIVERSAL' });
  expect((await browse().query(query)).body.data).toEqual([]);
  expect((await browse().query({ ...query, includeUniversal: true, search: p.sku })).body.data[0].match)
    .toEqual({ kind: 'UNIVERSAL' });
  for (const variant of [{ variantId: randomUUID() }, { year: 2025 }]) {
    const page = await browse().query({ ...query, ...variant, includeUniversal: true, search: p.sku }).expect(200);
    expect(page.body).toMatchObject({ data: [], pagination: { total: 0 } });
  }
  await p.update({ compatibilityType: 'UNVERIFIED' });
  expect((await browse(path)).body.data).toEqual([]);
});

it('keeps inactive synthetic variants out of universal searches and respects reserved paths', async () => {
  const { productId, input } = await fitmentFixture();
  const p = await Product.findByPk(productId, { rejectOnEmpty: true });
  await p.update({ slug: 'by-slug', compatibilityType: 'UNIVERSAL' });
  await publishFixture(productId);
  const inactive = await MotorcycleVariant.create({ generationId: (await MotorcycleVariant.findByPk(input.variantId,
    { rejectOnEmpty: true })).generationId, name: randomUUID(), slug: randomUUID(), yearFrom: 2018, isActive: false });
  const result = await browse().query({ variantId: inactive.id, includeUniversal: true, search: p.sku }).expect(200);
  expect(result.body.data).toEqual([]);
  for (const suffix of ['related', 'compatibilities']) {
    expect((await browse('/by-slug/' + suffix).expect(200)).body.data).toEqual([]);
  }
  await p.update({ slug: 'featured' });
  expect((await browse('/by-slug/featured').expect(200)).body.data.id).toBe(productId);
});

async function product() {
  return Product.create({ ...await fixture(), slug: randomUUID() });
}

const getChild = (path: string) => request(app).get(root + path).set(headers());
const removeChild = (path: string) => request(app).delete(root + path).set(headers());
const imageInput = { url: 'https://example.invalid/part.jpg', storagePath: 'products/test/part.jpg' };
const attributeInput = { attributeKey: 'Chain Pitch', label: 'Chain pitch', value: 525, isPublic: false };

async function fitmentFixture() {
  const named = () => ({ name: randomUUID(), slug: randomUUID() });
  const brand = await MotorcycleBrand.create(named());
  const segment = await MotorcycleSegment.create(named());
  const model = await MotorcycleModel.create({ ...named(), brandId: brand.id, segmentId: segment.id });
  const generation = await MotorcycleGeneration.create({ ...named(), modelId: model.id, yearFrom: 2017, yearTo: 2025 });
  const variant = await MotorcycleVariant.create({ ...named(), generationId: generation.id, yearFrom: 2018, yearTo: 2024 });
  const product = await Product.create({ ...await fixture(), slug: randomUUID(), compatibilityType: 'SPECIFIC' });
  return {
    productId: product.id, path: '/' + product.id + '/compatibilities',
    input: { variantId: variant.id, yearFrom: 2018, yearTo: null },
  };
}

it('enforces both fitment FKs and null-inclusive uniqueness under concurrency', async () => {
  const { productId, path, input } = await fitmentFixture();
  const results = await race(Product, post(path, input), post(path, input));
  expect(results.map(r => r.status).sort()).toEqual([201, 409]);
  const data = { productId, ...input };
  await expect(ProductCompatibility.create(data)).rejects.toBeInstanceOf(UniqueConstraintError);
  for (const field of ['variantId', 'productId']) {
    await expect(ProductCompatibility.create({ ...data, [field]: randomUUID() })).rejects.toBeInstanceOf(ForeignKeyConstraintError);
  }
  expect(await ProductCompatibility.count({ where: { productId }, transaction: reader() })).toBe(1);
});

it('serializes conflicting fitment decisions and joins the motorcycle hierarchy', async () => {
  const { productId, path, input } = await fitmentFixture();
  const first = await post(path, input).expect(201);
  const second = await post(path, { ...input, fitmentType: 'REQUIRES_MODIFICATION', yearFrom: 2020 }).expect(201);
  const verify = (id: string) => patch(path + '/' + id + '/verification', { verificationStatus: 'VERIFIED' });
  const results = await race(Product, verify(first.body.data.id), verify(second.body.data.id));
  expect(results.map(r => r.status).sort()).toEqual([200, 409]);
  const listed = await getChild(path).query({ verificationStatus: 'VERIFIED' }).expect(200);
  expect(listed.body.pagination.total).toBe(1);
  expect(listed.body.data[0].variant.generation.motorcycleModel.brand.isActive).toBe(true);
  const winner = listed.body.data[0];
  expect(winner.verifiedAt).toBeTruthy();
  await verify(winner.id).expect(200);
  expect(await AuditLog.count({ where: { entityId: winner.id, action: 'PRODUCT_COMPATIBILITY_VERIFICATION_CHANGED' },
    transaction: reader() })).toBe(1);
  await patch(path + '/' + winner.id, { sourceReference: 'Updated manual' }).expect(200);
  const saved = await ProductCompatibility.findOne({ where: { id: winner.id, productId }, transaction: reader() });
  expect(saved?.get()).toMatchObject({ verifiedAt: null, verificationStatus: 'PENDING' });
});

it('reverts fitment create, verification and delete on transactional audit failure', async () => {
  const { path, input } = await fitmentFixture();
  const failed = await failAudit('PRODUCT_COMPATIBILITY_CREATED', () => post(path, input));
  expect(await ProductCompatibility.findByPk(failed, { transaction: reader() })).toBeNull();
  const id = (await post(path, input).expect(201)).body.data.id;
  const item = path + '/' + id;
  await failAudit('PRODUCT_COMPATIBILITY_VERIFICATION_CHANGED',
    () => patch(item + '/verification', { verificationStatus: 'VERIFIED' }), id);
  await failAudit('PRODUCT_COMPATIBILITY_DELETED', () => removeChild(item), id);
  expect((await ProductCompatibility.findByPk(id, { transaction: reader() }))?.get())
    .toMatchObject({ verificationStatus: 'PENDING', verifiedAt: null });
  await removeChild(item).expect(200);
  expect(await ProductCompatibility.findByPk(id, { transaction: reader() })).toBeNull();
});

it('serializes duplicate listings, preserves decimal cents and searches by SKU', async () => {
  const { id: productId, sku } = await product();
  const create = () => post('/listings', { productId, title: 'Filter', regularPrice: '9999999999.99' });
  const results = await race(Product, create(), create());
  expect(results.map(r => r.status).sort()).toEqual([201, 409]);
  const result = await getChild('/listings').query({ search: sku }).expect(200);
  expect(result.body.data).toHaveLength(1);
  expect(result.body.data[0]).toMatchObject({ productId, regularPrice: '9999999999.99' });
  expect(await AuditLog.count({ where: { entityId: result.body.data[0].id }, transaction: reader() })).toBe(1);
});

it('prevents a published listing on a concurrently deactivated product', async () => {
  const { id: productId } = await product();
  const { body } = await post('/listings', { productId, title: 'Filter', priceOnRequest: true }).expect(201);
  const responses = await race(Product, patch('/listings/' + body.data.id + '/status', { action: 'PUBLISH' }),
    patch('/' + productId + '/status', { isActive: false }));
  expect(responses.map(r => r.status).sort()).toEqual([200, 409]);
  const listing = await ProductListing.findByPk(body.data.id, { transaction: reader() });
  expect(listing?.status).toBe(responses[0].status === 200 ? 'PUBLISHED' : 'DRAFT');
  expect((await Product.findByPk(productId, { transaction: reader() }))?.isActive).toBe(responses[0].status === 200);
});

it('rolls back commercial updates and makes publication idempotent', async () => {
  const { id: productId } = await product();
  const { body } = await post('/listings', { productId, title: 'Part', regularPrice: '10.00' }).expect(201);
  const id = body.data.id;
  const path = '/listings/' + id;
  const publish = () => patch(path + '/status', { action: 'PUBLISH' });
  await failAudit('PRODUCT_LISTING_PRICE_CHANGED', () => patch(path, { regularPrice: '20.00' }), id);
  await failAudit('PRODUCT_LISTING_PUBLISHED', publish, id);
  expect((await ProductListing.findByPk(id, { transaction: reader() }))?.get()).toMatchObject({
    regularPrice: '10.00', status: 'DRAFT', publishedAt: null,
  });
  await publish().expect(200);
  await publish().expect(200);
  expect(await AuditLog.count({ where: { entityId: id, action: 'PRODUCT_LISTING_PUBLISHED' }, transaction: reader() })).toBe(1);
});

it('serializes image promotions and enforces the partial unique index', async () => {
  const { id: productId } = await product();
  const path = '/' + productId + '/images';
  const a = await post(path, imageInput).expect(201);
  const b = await post(path, { ...imageInput, url: 'https://example.invalid/b.jpg' }).expect(201);
  const promote = (id: string) => patch(path + '/' + id + '/primary', { isPrimary: true });
  const results = await race(Product, promote(a.body.data.id), promote(b.body.data.id));
  expect(results.map(r => r.status)).toEqual([200, 200]);
  const where = { productId, isActive: true, isPrimary: true };
  expect(await ProductImage.count({ where, transaction: reader() })).toBe(1);
  await expect(ProductImage.create({ ...imageInput, ...where })).rejects.toBeInstanceOf(UniqueConstraintError);
});

it('restores both images on audit failure and clears the primary on deactivation', async () => {
  const { id: productId } = await product();
  const path = '/' + productId + '/images';
  const first = (await post(path, { ...imageInput, isPrimary: true }).expect(201)).body.data.id;
  const second = (await post(path, imageInput).expect(201)).body.data.id;
  await failAudit('PRODUCT_IMAGE_PRIMARY_CHANGED', () => patch(path + '/' + second + '/primary', { isPrimary: true }), second);
  expect((await ProductImage.findByPk(first, { transaction: reader() }))?.isPrimary).toBe(true);
  expect((await ProductImage.findByPk(second, { transaction: reader() }))?.isPrimary).toBe(false);
  await patch(path + '/' + first + '/status', { isActive: false }).expect(200);
  await patch(path + '/' + first + '/primary', { isPrimary: true }).expect(409);
  expect(await ProductImage.count({ where: { productId, isPrimary: true }, transaction: reader() })).toBe(0);
  await removeChild(path + '/' + first).expect(200);
});

it('enforces normalized attribute uniqueness per product across sessions', async () => {
  const { id } = await product();
  const path = '/' + id + '/attributes';
  const results = await race(Product, post(path, attributeInput), post(path, { ...attributeInput, attributeKey: 'chain-pitch' }));
  expect(results.map(r => r.status).sort()).toEqual([201, 409]);
  const rows = (await getChild(path).expect(200)).body.data;
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ attributeKey: 'chain_pitch', value: 525, isPublic: false });
  const other = '/' + (await product()).id + '/attributes';
  await post(other, attributeInput).expect(201);
  await removeChild(other + '/' + rows[0].id).expect(404);
});

it('rolls back attribute visibility and deletion on audit failures', async () => {
  const path = '/' + (await product()).id + '/attributes';
  const id = (await post(path, attributeInput).expect(201)).body.data.id;
  const item = path + '/' + id;
  await failAudit('PRODUCT_ATTRIBUTE_UPDATED', () => patch(item, { isPublic: true }), id);
  await failAudit('PRODUCT_ATTRIBUTE_DELETED', () => removeChild(item), id);
  expect((await ProductAttribute.findByPk(id, { transaction: reader() }))?.isPublic).toBe(false);
  await removeChild(item).expect(200);
});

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

// Synchronize immediately before both locking reads on the same entity.
async function race(model: ModelStatic<Model>, first: request.Test, second: request.Test) {
  const pids = new Set<number>();
  const xids = new Set<string>();
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  let expired = false;
  const timeout = setTimeout(() => { expired = true; release(); }, 5000);
  model.addHook('beforeFind', 'fixtureBarrier', async options => {
    if (!options.lock || !options.transaction || pids.size >= 2) return;
    const { pid, xid } = await independent(options.transaction);
    if (pids.has(pid) || xids.has(xid)) throw new Error('Transactions must be independent');
    pids.add(pid);
    xids.add(xid);
    if (pids.size === 2) {
      clearTimeout(timeout);
      release();
    }
    await gate;
    if (expired) throw new Error('Locking reads did not overlap');
  });
  try {
    const results = await Promise.allSettled([first, second].map(req => req.timeout({ deadline: 30000 })));
    expect(expired).toBe(false);
    expect(pids.size).toBe(2);
    expect(xids.size).toBe(2);
    return results.map(result => {
      if (result.status === 'rejected') throw result.reason;
      return result.value;
    });
  } finally {
    clearTimeout(timeout);
    release();
    model.removeHook('beforeFind', 'fixtureBarrier');
  }
}

it('rejects normalized duplicates and serializes concurrent promotions by product and type', async () => {
  const { id: productId } = await product();
  const path = '/' + productId + '/identifiers';
  const create = (value: string) => post(path, { identifierType: 'OEM', value });
  const a = await create('ab-12').expect(201);
  await create('AB 12').expect(409);
  await expect(ProductIdentifier.create({
    productId, identifierType: 'OEM', value: 'AB 12', normalizedValue: 'AB12',
  })).rejects.toMatchObject({ parent: { code: '23505', constraint: 'uq_product_identifier' } });
  const b = await create('B2').expect(201);
  await post(path, { identifierType: 'MPN', value: 'AB12', isPrimary: true }).expect(201);
  const promote = (id: string) => patch(path + '/' + id, { isPrimary: true });
  const responses = await race(Product, promote(a.body.data.id), promote(b.body.data.id));
  expect(responses.map(r => r.status)).toEqual([200, 200]);
  const winner = await ProductIdentifier.findOne({
    where: { productId, identifierType: 'OEM', isPrimary: true }, transaction: reader(),
  });
  expect([a.body.data.id, b.body.data.id]).toContain(winner?.id);
  expect(await AuditLog.count({
    where: { userId, action: 'PRODUCT_IDENTIFIER_UPDATED', entityId: [a.body.data.id, b.body.data.id] },
    transaction: reader(),
  })).toBe(2);
  await expect(ProductIdentifier.create({
    productId, identifierType: 'OEM', value: 'C3', normalizedValue: 'C3', isPrimary: true,
  })).rejects.toMatchObject({ parent: { code: '23505', constraint: 'uq_product_primary_identifier' } });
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
    const results = await race(brands ? ProductBrand : Category, write, patch('/' + resource + '/' + id + '/status', { isActive: false }));
    expect(results.filter(r => r.status === 409)).toHaveLength(1);
    const [productResponse, parentResponse] = results;
    const productWon = productResponse.status !== 409;
    expect(productResponse.status).toBe(productWon ? (draft ? 200 : 201) : 409);
    expect(parentResponse.status).toBe(productWon ? 409 : 200);
    const conflict = productWon ? parentResponse : productResponse;
    expect(['CONCURRENT_MODIFICATION', 'CATEGORY_CONCURRENT_UPDATE',
      brands ? 'PRODUCT_BRAND_INACTIVE' : 'CATEGORY_INACTIVE',
      brands ? 'PRODUCT_BRAND_HAS_ACTIVE_PRODUCTS' : 'CATEGORY_HAS_ACTIVE_PRODUCTS',
    ]).toContain(conflict.body.code);
    const parent = brands ? await ProductBrand.findByPk(id) : await Category.findByPk(id);
    const active = await Product.count({ where: { categoryId: input.categoryId, isActive: true } });
    expect(active).toBe(productWon ? 1 : 0);
    expect(parent?.isActive).toBe(productWon);
    expect(await AuditLog.count({ where: { userId, entityId: id }, transaction: reader() }))
      .toBe(productWon ? 0 : 1);
    const saved = await Product.findOne({ where: { sku: input.sku } });
    if (productWon || draft) expect(saved).toMatchObject({
      categoryId: input.categoryId, brandId: input.brandId, isActive: productWon,
    });
    else expect(saved).toBeNull();
  });
}

it('returns HTTP 409 when serializable product edits share an old snapshot', async () => {
  const { id } = await product();
  const responses = await race(Product, patch('/' + id, { name: 'First' }), patch('/' + id, { name: 'Second' }));
  expect(responses.map(r => r.status).sort()).toEqual([200, 409]);
  expect(responses.find(r => r.status === 409)?.body.code).toBe('CONCURRENT_MODIFICATION');
  const winner = responses[0].status === 200 ? 'First' : 'Second';
  expect((await Product.findByPk(id, { transaction: reader() }))?.name).toBe(winner);
  expect(await AuditLog.count({ where: { userId, entityId: id } })).toBe(1);
});

it('rolls back edits, primary replacement and deletion when audit persistence fails', async () => {
  const { id, name } = await product();
  const path = '/' + id + '/identifiers';
  const primary = await post(path, { identifierType: 'OEM', value: 'X', isPrimary: true }).expect(201);
  const other = await post(path, { identifierType: 'OEM', value: 'Y' }).expect(201);
  const url = root + path + '/' + primary.body.data.id;
  const remove = () => request(app).delete(url).set(headers());
  const transaction = reader();
  const count = () => AuditLog.count({ where: { userId }, transaction });
  const before = await count();
  await failAudit('PRODUCT_UPDATED', () => patch('/' + id, { name: 'Changed' }), id);
  await failAudit('PRODUCT_IDENTIFIER_UPDATED',
    () => patch(path + '/' + other.body.data.id, { isPrimary: true }), other.body.data.id);
  await failAudit('PRODUCT_IDENTIFIER_DELETED', remove, primary.body.data.id);
  expect((await Product.findByPk(id, { transaction }))?.name).toBe(name);
  expect((await ProductIdentifier.findByPk(primary.body.data.id, { transaction }))?.isPrimary).toBe(true);
  expect((await ProductIdentifier.findByPk(other.body.data.id, { transaction }))?.isPrimary).toBe(false);
  expect(await count()).toBe(before);
  await remove().expect(200);
  expect(await ProductIdentifier.findByPk(primary.body.data.id, { transaction })).toBeNull();
  expect((await ProductIdentifier.findByPk(other.body.data.id, { transaction }))?.isPrimary).toBe(false);
  expect(await count()).toBe(before + 1);
});

async function failAudit(action: string, send: () => request.Test, entityId?: string) {
  let attempted: { id: string; entityId: string | null } | undefined;
  AuditLog.addHook('afterCreate', 'auditFailure', async (event, options) => {
    const { id, entityId: affected, userId: actor, action: recorded } = event.get();
    if (actor !== userId || recorded !== action ||
        (entityId && affected !== entityId) || !options.transaction) return;
    await independent(options.transaction);
    attempted = { id, entityId: affected };
    throw new Error('Injected failure after audit insertion');
  });
  try {
    const response = await send().expect(500);
    expect(response.body.code).toBe('AUDIT_WRITE_FAILED');
  } finally {
    AuditLog.removeHook('afterCreate', 'auditFailure');
  }
  if (!attempted?.entityId) throw new Error('Audit hook was not reached inside a separate transaction');
  expect(await AuditLog.findByPk(attempted.id, { transaction: reader() })).toBeNull();
  return attempted.entityId;
}

for (const resource of ['brands', 'categories']) {
  const brand = resource === 'brands';
  const entity = brand ? 'PRODUCT_BRAND' : 'CATEGORY';
  const path = '/' + resource;
  const observe = (id: string) => brand
    ? ProductBrand.findByPk(id, { transaction: reader() })
    : Category.findByPk(id, { transaction: reader() });

  it.each(brand ? ['create', 'edit', 'activate', 'deactivate']
    : ['create', 'edit', 'activate', 'deactivate', 'reparent'])(
    'verifies ' + resource + ' rollback and commit for %s', async operation => {
      const create = operation === 'create';
      const transition = operation === 'activate' || operation === 'deactivate';
      const name = randomUUID();
      const seed = create ? null : await post(path, {
        name, isActive: operation !== 'activate',
      }).expect(201);
      const id = seed?.body.data.id;
      const original = id ? (await observe(id))?.toJSON() : null;
      if (!create) expect(original).toBeTruthy();
      const change = transition ? { isActive: operation === 'activate' }
        : operation === 'reparent' ? { parentId: (await fixture()).categoryId }
        : { name: create ? name : randomUUID() };
      const send = () => create ? post(path, change)
        : patch(path + '/' + id + (transition ? '/status' : ''), change);
      const suffix = create ? 'CREATED' : transition
        ? operation === 'activate' ? 'ACTIVATED' : 'DEACTIVATED' : 'UPDATED';
      const action = entity + '_' + suffix;
      const count = () => AuditLog.count({ where: { userId, entity }, transaction: reader() });
      const before = await count();
      const failedId = await failAudit(action, send, id);
      expect((await observe(failedId))?.toJSON() ?? null).toEqual(original);
      expect(await count()).toBe(before);
      const result = await send().expect(create ? 201 : 200);
      const savedId = result.body.data.id;
      expect((await observe(savedId))?.toJSON()).toMatchObject(change);
      expect(await AuditLog.count({
        where: { userId, entity, entityId: savedId, action }, transaction: reader(),
      })).toBe(1);
      if (transition) await send().expect(200);
      expect(await count()).toBe(before + 1);
    });
}
