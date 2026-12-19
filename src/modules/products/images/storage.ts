import { randomUUID } from 'node:crypto';
import { Storage } from '@google-cloud/storage';
import sharp from 'sharp';
import { env } from '../../../config/env';
import { ProductServiceError } from '../shared/product-service.error';

const limit = 5 * 1024 * 1024;
const invalid = () => new ProductServiceError(400, 'INVALID_IMAGE', 'Invalid or unsupported image');
const unavailable = () => new ProductServiceError(503, 'STORAGE_UNAVAILABLE', 'Image storage unavailable');
export const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
export function objectKey(product: string, object: string) {
  if (!uuid.test(product) || !uuid.test(object)) throw invalid();
  return 'lsg-managed/' + product + '/' + object + '.webp';
}
export function objectUrl(object: string) {
  if (!uuid.test(object)) throw invalid();
  return '/api/v1/public/media/' + object + '.webp';
}
export async function encodeImage(body: Buffer, mime: string, extension: string) {
  if (!Buffer.isBuffer(body) || !body.length || body.length > limit) throw invalid();
  const magic = body.subarray(0,12).toString('hex');
  if (!/^(ffd8ff|89504e470d0a1a0a|52494646.{8}57454250|.{8}6674797061766966)/.test(magic)) throw invalid();
  try {
    const input = sharp(body, { limitInputPixels: 16000000, failOn: 'warning' });
    const meta = await input.metadata();
    const format = meta.format === 'heif' && meta.compression === 'av1' ? 'avif' : meta.format;
    if (!['jpeg','webp','png','avif'].includes(format) || mime !== 'image/' + format ||
        (extension === 'jpg' ? 'jpeg' : extension) !== format || (meta.pages ?? 1) !== 1) throw invalid();
    const bytes = await input.rotate().resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 84 }).toBuffer();
    if (bytes.length > limit) throw invalid();
    return bytes;
  } catch { throw invalid(); }
}

let client: Storage | undefined;
function bucket() {
  if (!env.FIREBASE_STORAGE_BUCKET) throw unavailable();
  client ??= new Storage({ retryOptions: { maxRetries: 2 } });
  return client.bucket(env.FIREBASE_STORAGE_BUCKET);
}
export const objects = {
  async candidates(product: string, pageToken?: string) {
    if (!uuid.test(product)) throw invalid();
    const prefix = 'lsg-managed/' + product + '/';
    const [files, next] = await bucket().getFiles({ prefix, maxResults: 50, autoPaginate: false, pageToken });
    const items = files.flatMap(file => {
      const object = file.name.slice(prefix.length, -5);
      const meta = file.metadata;
      if (!uuid.test(object) || file.name !== objectKey(product, object) ||
          meta.metadata?.product !== product || meta.metadata?.object !== object ||
          !meta.timeCreated || !(Date.now() - Date.parse(meta.timeCreated) > 86400000)) return [];
      return [{ object, storagePath: file.name }];
    });
    return { items, next: next?.pageToken ?? null };
  },
  async put(product: string, object: string, bytes: Buffer) {
    const file = bucket().file(objectKey(product, object));
    await file.save(bytes, { resumable: false, validation: 'crc32c', preconditionOpts: { ifGenerationMatch: 0 },
      metadata: { contentType: 'image/webp', cacheControl: 'private,no-store', metadata: { product, object } } });
  },
  async inspect(product: string, object: string) {
    const [m] = await bucket().file(objectKey(product,object)).getMetadata();
    if (m.metadata?.product !== product || m.metadata?.object !== object || m.contentType !== 'image/webp' ||
        !m.generation || !m.timeCreated || !Number(m.size) || Number(m.size) > limit) throw unavailable();
    return { generation: String(m.generation), size: Number(m.size), created: Date.parse(m.timeCreated) };
  },
  async remove(product: string, object: string, generation: string) {
    await bucket().file(objectKey(product, object)).delete({ ifGenerationMatch: generation });
  },
  async read(product: string, object: string, generation: string) {
    const [bytes] = await bucket().file(objectKey(product, object), { generation }).download({ validation: 'crc32c' });
    return bytes;
  },
};

export async function upload(product: string, bytes: Buffer) {
  const object = randomUUID();
  const storagePath = objectKey(product, object);
  try {
    await objects.put(product, object, bytes);
    const meta = await objects.inspect(product, object);
    if (meta.size !== bytes.length) throw unavailable();
    return { storagePath, url: objectUrl(object) };
  } catch { throw unavailable(); }
}
export async function removeObject(product: string, object: string, orphan = false) {
  try {
    const meta = await objects.inspect(product, object);
    if (orphan && !(Date.now() - meta.created > 86400000)) throw unavailable();
    await objects.remove(product, object, meta.generation);
  } catch { throw unavailable(); }
}
export async function readObject(product: string, object: string) {
  try {
    const meta = await objects.inspect(product, object);
    return await objects.read(product, object, meta.generation);
  } catch { throw unavailable(); }
}
