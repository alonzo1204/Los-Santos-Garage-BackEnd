import sharp from 'sharp';
import { encodeImage, objectKey, objectUrl, objects, readObject, removeObject, upload } from '../src/modules/products/images/storage';
import { randomUUID } from 'node:crypto';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import request from 'supertest';
import { DatabaseError, Transaction, UniqueConstraintError } from 'sequelize';
import app from '../src/app';
import { env } from '../src/config/env';
import { sequelize } from '../src/config/database';
import { AuditLog, AuthSession, initializeModels, Product, ProductAttribute, ProductImage, User } from '../src/database/models';
import { generateAccessToken } from '../src/modules/auth/utils/token.util';
import { createProductImageSchema } from '../src/modules/products/images/product-image.schema';
import { createProductAttributeSchema } from '../src/modules/products/attributes/product-attribute.schema';

initializeModels(sequelize);
const userId = randomUUID();
const sessionId = randomUUID();
const productId = randomUUID();
const id = randomUUID();
const auth = 'Bearer ' + generateAccessToken(userId, sessionId);
const root = env.API_PREFIX + '/admin/products/' + productId;
const images = root + '/images';
const attributes = root + '/attributes';
const image = images + '/' + id;
const attribute = attributes + '/' + id;
const photo = { url: 'https://example.invalid/part.jpg', storagePath: 'products/test/part.jpg', altText: 'Part' };
const spec = { attributeKey: 'Chain Pitch', label: 'Chain pitch', value: 525, isPublic: false };
const get = (path: string) => request(app).get(path).set('Authorization', auth);
const post = (path: string, input: object) => request(app).post(path).set('Authorization', auth).send(input);
const patch = (path: string, input: object) => request(app).patch(path).set('Authorization', auth).send(input);
const remove = (path: string) => request(app).delete(path).set('Authorization', auth);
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
  const findProduct = vi.spyOn(Product, 'findByPk').mockResolvedValue(Product.build({ id: productId } as Product));
  const audit = vi.spyOn(AuditLog, 'create').mockResolvedValue(AuditLog.build());
  const img = ProductImage.build({ ...photo, id, productId, isPrimary: false, isActive: true }, { isNewRecord: false, raw: true });
  const old = ProductImage.build({ ...photo, id: randomUUID(), productId, isPrimary: true, isActive: true });
  const attr = ProductAttribute.build({ ...spec, id, productId, attributeKey: 'chain_pitch' }, { isNewRecord: false, raw: true });
  const findImage = vi.spyOn(ProductImage, 'findOne').mockResolvedValue(img);
  const findAttribute = vi.spyOn(ProductAttribute, 'findOne').mockResolvedValue(attr);
  const addImage = vi.spyOn(ProductImage, 'create').mockResolvedValue(img);
  const addAttribute = vi.spyOn(ProductAttribute, 'create').mockResolvedValue(attr);
  const saveImage = vi.spyOn(img, 'save').mockResolvedValue(img);
  const saveAttribute = vi.spyOn(attr, 'save').mockResolvedValue(attr);
  const change = vi.spyOn(img, 'update').mockImplementation(async data => Object.assign(img, data));
  const displace = vi.spyOn(old, 'update').mockResolvedValue(old);
  const deleteImage = vi.spyOn(img, 'destroy').mockResolvedValue(undefined);
  const deleteAttribute = vi.spyOn(attr, 'destroy').mockResolvedValue(undefined);
  return { commit, rollback, findProduct, audit, img, old, attr, findImage, findAttribute, addImage, addAttribute,
    saveImage, saveAttribute, change, displace, deleteImage, deleteAttribute };
}
let db: ReturnType<typeof setup>;
beforeEach(() => {
  permissions = ['products.create', 'products.update', 'products.read', 'products.delete'];
  db = setup();
});

it('lists only unreferenced owned keys and never returns private paths', async () => {
  const free=randomUUID();
  const linked=objectKey(productId,id);
  db.img.storagePath=linked;
  vi.spyOn(objects,'candidates').mockResolvedValue({items:[
    { object:id, storagePath:linked }, { object:free, storagePath:objectKey(productId,free) }],next:null});
  vi.spyOn(ProductImage,'findAll').mockResolvedValue([db.img]);
  const result=await get(images+'/orphans').expect(200);
  expect(result.body).toEqual({success:true,data:[{objectId:free}],next:null});
});
it('does not remove managed bytes if transactional audit fails', async () => {
  db.img.storagePath=objectKey(productId,id);
  db.img.url=objectUrl(id);
  db.audit.mockRejectedValue(new Error('audit failure'));
  const del=vi.spyOn(objects,'remove');
  await remove(image).expect(500);
  expect(db.rollback).toHaveBeenCalledOnce();
  expect(del).not.toHaveBeenCalled();
});
it('signals a retry after an unavailable storage delete without disclosing a path', async () => {
  db.img.storagePath=objectKey(productId,id);
  db.img.url=objectUrl(id);
  vi.spyOn(objects,'inspect').mockRejectedValue(new Error('private details'));
  const result=await remove(image).expect(200);
  expect(db.commit).toHaveBeenCalledOnce();
  expect(result.body.data).toMatchObject({cleanupPending:true,object:id});
  expect(result.text).not.toMatch(/lsg-managed|private details/);
});
afterEach(() => vi.restoreAllMocks());

it.each(['javascript:alert(1)', 'data:image/png;base64,AA', 'file:///tmp/x', 'ftp://example.invalid',
  'http://example.invalid/x', 'https://user:pass@example.invalid', 'https://example.invalid/?token=test',
  'https://', '//example.invalid/x'])('rejects unsafe URL %s', url => {
  expect(createProductImageSchema.safeParse({ url }).success).toBe(false);
});
it.each(['/root/x', '../x', 'a/../x', 'a//x', 'a\\b', 'folder/%2e%2e/x', 'gs://bucket/x', 'x?y', 'a'.repeat(1025)])
('rejects non-object path %s', storagePath => {
  expect(createProductImageSchema.safeParse({ ...photo, storagePath }).success).toBe(false);
});
it('accepts a public Firebase media URL without a token', () => {
  expect(createProductImageSchema.safeParse({
    ...photo, url: 'https://firebasestorage.googleapis.com/v0/b/example/o/products%2Ftest%2Fpart.jpg?alt=media',
  }).success).toBe(true);
});
it.each(['Chain Pitch', '  chain--pitch ', 'CHAIN_PITCH', 'chain__pitch'])('normalizes %s', attributeKey => {
  expect(createProductAttributeSchema.parse({ ...spec, attributeKey }).attributeKey).toBe('chain_pitch');
});
it.each([{ value: null }, { value: ' ' }, { attributeKey: '123' }, { attributeKey: 'unsafe.key' },
  { unit: 'x'.repeat(31) }, { label: 'x'.repeat(151) }, { attributeKey: 'a'.repeat(101) },
  { value: { constructor: 'bad' } }, { value: [[[[[1]]]]] }, { sortOrder: -1 }, { isPublic: 'true' }])
('rejects invalid attributes %j', input => {
  expect(createProductAttributeSchema.safeParse({ ...spec, ...input }).success).toBe(false);
});

it('creates, edits and removes only image metadata', async () => {
  await post(images, photo).expect(201);
  expect(db.addImage.mock.calls[0][0]).toMatchObject({ productId, ...photo, isActive: true, isPrimary: false });
  await patch(image, { storagePath: null, altText: 'Updated', sortOrder: 2 }).expect(200);
  expect(db.saveImage).toHaveBeenCalledOnce();
  db.img.isPrimary = true;
  await remove(image).expect(200);
  expect(db.deleteImage).toHaveBeenCalledOnce();
  expect(db.audit.mock.calls[2][0]?.metadata).toMatchObject({ wasPrimary: true });
  expect(JSON.stringify(db.audit.mock.calls.map(([event]) => event?.metadata))).not.toContain(photo.url);
});

it('promotes in order under one product lock and avoids repeated audit', async () => {
  db.findImage.mockResolvedValueOnce(db.img).mockResolvedValueOnce(db.old);
  await patch(image + '/primary', { isPrimary: true }).expect(200);
  const transaction = db.findProduct.mock.calls[0][1]?.transaction;
  expect(transaction).toBeInstanceOf(Transaction);
  expect(db.findProduct.mock.calls[0][1]?.lock).toBe(Transaction.LOCK.UPDATE);
  expect(db.displace).toHaveBeenCalledWith({ isPrimary: false }, { transaction });
  expect(db.displace.mock.invocationCallOrder[0]).toBeLessThan(db.change.mock.invocationCallOrder[0]);
  expect(db.audit.mock.calls[0][1]?.transaction).toBe(transaction);
  expect(db.audit.mock.calls[0][0]?.metadata).toMatchObject({ replacedId: db.old.id });
  await patch(image + '/primary', { isPrimary: true }).expect(200);
  expect(db.audit).toHaveBeenCalledOnce();
  await patch(image + '/primary', { isPrimary: false }).expect(200);
  expect(db.img.isPrimary).toBe(false);
});

it('clears primary on deactivation and never promotes inactive images', async () => {
  db.img.isPrimary = true;
  await patch(image + '/status', { isActive: false }).expect(200);
  await patch(image + '/status', { isActive: false }).expect(200);
  await patch(image + '/primary', { isPrimary: true }).expect(409);
  expect(db.audit).toHaveBeenCalledOnce();
  await patch(image + '/status', { isActive: true }).expect(200);
  expect(db.img.isPrimary).toBe(false);
  await post(images, { ...photo, isPrimary: true, isActive: false }).expect(400);
});

it('creates a primary only with permission to displace the previous one', async () => {
  permissions = ['products.create'];
  await post(images, { ...photo, isPrimary: true }).expect(403);
  permissions.push('products.update');
  db.findImage.mockResolvedValueOnce(db.old);
  await post(images, { ...photo, isPrimary: true }).expect(201);
  expect(db.displace.mock.invocationCallOrder[0]).toBeLessThan(db.addImage.mock.invocationCallOrder[0]);
});

it('creates private attributes, edits a unit, toggles visibility and deletes', async () => {
  await post(attributes, spec).expect(201);
  expect(db.addAttribute.mock.calls[0][0]).toMatchObject({ attributeKey: 'chain_pitch', productId, isPublic: false });
  await patch(attribute, { attributeKey: 'Chain pitch', value: 525 }).expect(200);
  expect(db.saveAttribute).not.toHaveBeenCalled();
  const result = await patch(attribute, { value: 41, unit: 'mm', isPublic: true }).expect(200);
  expect(result.body.data).toMatchObject({ value: 41, unit: 'mm', isPublic: true });
  await remove(attribute).expect(200);
  expect(db.deleteAttribute).toHaveBeenCalledOnce();
  expect(db.audit).toHaveBeenCalledTimes(3);
});

it('includes private and inactive records in bounded administrative lists', async () => {
  db.img.isActive = false;
  const list = vi.spyOn(ProductImage, 'findAndCountAll').mockResolvedValue(
    { count: 1, rows: [db.img] } as unknown as Awaited<ReturnType<typeof ProductImage.findAndCountAll>>);
  vi.spyOn(ProductAttribute, 'findAndCountAll').mockResolvedValue(
    { count: 1, rows: [db.attr] } as unknown as Awaited<ReturnType<typeof ProductAttribute.findAndCountAll>>);
  expect((await get(images + '?page=2&limit=2').expect(200)).body.data[0].isActive).toBe(false);
  expect(list.mock.calls[0][0]).toMatchObject({ where: { productId }, limit: 2, offset: 2,
    order: [['sortOrder', 'ASC'], ['createdAt', 'ASC'], ['id', 'ASC']] });
  expect((await get(attributes).expect(200)).body.data[0].isPublic).toBe(false);
  await get(images + '?limit=101').expect(400);
  await get(attributes + '?other=1').expect(400);
});

for (const [path, item, data] of [[images, image, photo], [attributes, attribute, spec]] as const) {
  it('checks parent, ownership and strict payloads for ' + path.split('/').pop(), async () => {
    db.findProduct.mockResolvedValue(null);
    await post(path, data).expect(404);
    await get(path).expect(404);
    db.findProduct.mockResolvedValue(Product.build({ id: productId } as Product));
    const find = path === images ? db.findImage : db.findAttribute;
    find.mockResolvedValue(null);
    await patch(item, data).expect(404);
    await remove(item).expect(404);
    expect(find.mock.calls[0][0]?.where).toEqual({ productId, id });
    await patch(item, { ...data, productId: randomUUID() }).expect(400);
    await patch(item, {}).expect(400);
    expect(db.audit).not.toHaveBeenCalled();
  });

  it('requires technical permissions for ' + path.split('/').pop(), async () => {
    permissions = ['listings.update', 'listings.publish'];
    await request(app).get(path).expect(401);
    await get(path).expect(403);
    await post(path, data).expect(403);
    await patch(item, data).expect(403);
    await remove(item).expect(403);
    permissions = ['products.update'];
    await remove(item).expect(403);
    if (path === images) {
      await patch(item, { isActive: false }).expect(400);
      await patch(item, { isPrimary: true }).expect(400);
      await patch(item + '/status', { isActive: false }).expect(403);
    }
    expect(db.findProduct).not.toHaveBeenCalled();
  });

  it('rolls back audit failure for ' + path.split('/').pop(), async () => {
    db.audit.mockRejectedValueOnce(new Error('sensitive details'));
    const response = await post(path, data).expect(500);
    expect(response.body.code).toBe('AUDIT_WRITE_FAILED');
    expect(response.text).not.toContain('sensitive details');
    expect(db.rollback).toHaveBeenCalledOnce();
    expect(db.commit).not.toHaveBeenCalled();
  });
}

it('maps duplicate keys and concurrent promotions to HTTP 409', async () => {
  db.addAttribute.mockRejectedValueOnce(new UniqueConstraintError({}));
  await post(attributes, spec).expect(409);
  db.change.mockRejectedValueOnce(new DatabaseError(Object.assign(new Error(), { code: '40001', sql: '' })));
  db.findImage.mockResolvedValueOnce(db.img).mockResolvedValueOnce(null);
  await patch(image + '/primary', { isPrimary: true }).expect(409);
  expect(db.rollback).toHaveBeenCalledTimes(2);
});

it('rolls back displaced primary when audit fails', async () => {
  db.findImage.mockResolvedValueOnce(db.img).mockResolvedValueOnce(db.old);
  db.audit.mockRejectedValueOnce(new Error('private'));
  await patch(image + '/primary', { isPrimary: true }).expect(500);
  expect(db.displace).toHaveBeenCalledOnce();
  expect(db.rollback).toHaveBeenCalledOnce();
  expect(db.commit).not.toHaveBeenCalled();
});

it.each(['jpeg', 'png', 'webp', 'avif'] as const)('decodes %s and strips input metadata', async format => {
  const input = await sharp({ create: { width: 8, height: 4, channels: 3, background: '#222' } })
    .toFormat(format).withExif({ IFD0: { Copyright: 'test marker' } }).toBuffer();
  const result = await encodeImage(input, 'image/' + format, format);
  const meta = await sharp(result).metadata();
  expect(meta.format).toBe('webp');
  expect(meta.exif).toBeUndefined();
});
it('rejects oversized, corrupt, mislabelled and vector files', async () => {
  const bytes = await sharp({ create: { width: 5, height: 5, channels: 3, background: 'red' } }).png().toBuffer();
  for (const invalid of [Buffer.alloc(5242881), Buffer.from('<svg/>'), bytes.subarray(0,12)]) {
    await expect(encodeImage(invalid,'image/png','png')).rejects.toMatchObject({statusCode:400});
  }
  await expect(encodeImage(bytes,'image/jpeg','jpeg')).rejects.toThrow();
  await expect(encodeImage(bytes,'image/png','jpg')).rejects.toThrow();
});
it('reserves managed keys and refuses traversal', () => {
  expect(() => objectKey(productId,'../other')).toThrow();
  expect(createProductImageSchema.safeParse({ ...photo, storagePath: objectKey(productId,id) }).success).toBe(false);
});
it('checks upload RBAC before calling the storage provider', async () => {
  permissions=['products.read'];
  const put = vi.spyOn(objects,'put');
  await request(app).post(images+'/upload?ext=png').expect(401);
  await post(images+'/upload?ext=png',{}).expect(403);
  await remove(images+'/orphans/'+id).expect(403);
  expect(put).not.toHaveBeenCalled();
});
it('uploads server-named WebP and audits creation only after confirmation', async () => {
  const png=await sharp({create:{width:5,height:5,channels:3,background:'red'}}).png().toBuffer();
  const put=vi.spyOn(objects,'put').mockResolvedValue(undefined);
  vi.spyOn(objects,'inspect').mockImplementation(async()=>({generation:'1',size:put.mock.calls[0][2].length,created:1}));
  await request(app).post(images+'/upload?ext=png').set('Authorization',auth).type('image/png').send(png).expect(201);
  const [owner,key]=put.mock.calls[0];
  expect(owner).toBe(productId);
  expect(db.addImage.mock.calls[0][0]).toMatchObject({storagePath:objectKey(owner,key),url:objectUrl(key),isPrimary:false});
  expect(db.audit).toHaveBeenCalledOnce();
});
it('does not disclose storage errors or accept an incomplete upload', async () => {
  vi.spyOn(objects,'put').mockResolvedValue(undefined);
  vi.spyOn(objects,'inspect').mockResolvedValueOnce({generation:'4',size:13,created:1}).mockRejectedValue(new Error('private'));
  await expect(upload(productId,Buffer.from('x'))).rejects.toMatchObject({statusCode:503});
  await expect(readObject(productId,id)).rejects.toMatchObject({code:'STORAGE_UNAVAILABLE'});
  expect(db.addImage).not.toHaveBeenCalled();
});
it('does not delete another product object or detach it via patch', async () => {
  db.img.storagePath=objectKey(randomUUID(),id);
  db.img.url=objectUrl(id);
  const del=vi.spyOn(objects,'remove');
  await patch(image,{storagePath:null}).expect(409);
  await remove(image).expect(409);
  expect(del).not.toHaveBeenCalled();
  expect(db.deleteImage).not.toHaveBeenCalled();
});
it('requires generation confirmation and a grace period for orphans', async () => {
  const del=vi.spyOn(objects,'remove').mockResolvedValue(undefined);
  vi.spyOn(objects,'inspect').mockResolvedValueOnce({generation:'4',size:100,created:Date.now()})
    .mockResolvedValue({generation:'5',size:100,created:1});
  await expect(removeObject(productId,id,true)).rejects.toThrow();
  expect(del).not.toHaveBeenCalled();
  await removeObject(productId,id,true);
  expect(del).toHaveBeenCalledWith(productId,id,'5');
});
it('keeps referenced objects even with delete permission', async () => {
  vi.spyOn(ProductImage,'count').mockResolvedValue(1);
  const del=vi.spyOn(objects,'remove');
  await remove(images+'/orphans/'+id).expect(409);
  expect(del).not.toHaveBeenCalled();
});
