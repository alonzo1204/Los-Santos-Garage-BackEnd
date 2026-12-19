import { raw, Router } from 'express';
import { QueryTypes } from 'sequelize';
import { z } from 'zod';
import sharp from 'sharp';
import { env } from '../../../config/env';
import { sequelize } from '../../../config/database';
import { ProductImage } from '../../../database/models';
import { auditService } from '../../audit/audit.service';
import { productActor } from '../shared/product-audit';
import { productParams, requireProduct, writeChild } from '../shared/product-child';
import { ProductServiceError } from '../shared/product-service.error';
import { visible } from '../public/public-product.service';
import { imageService } from './product-image.service';
import { encodeImage, objectKey, objects, readObject, removeObject, upload, uuid } from './storage';
import type { ProductCatalogRouteGuards } from '../catalog/product.routes';

export function mountUploads(router: Router, guards: ProductCatalogRouteGuards) {
  router.get('/orphans', guards.read, guards.delete, async (req, res) => {
    const { productId } = productParams.parse(req.params);
    const { cursor } = z.object({ cursor: z.string().min(1).max(2048).optional() }).strict().parse(req.query);
    await requireProduct(productId);
    const page = await objects.candidates(productId, cursor).catch(() => {
      throw new ProductServiceError(503, 'STORAGE_UNAVAILABLE', 'Image storage unavailable');
    });
    const used = await ProductImage.findAll({
      attributes: ['storagePath'], where: { storagePath: page.items.map(item => item.storagePath) },
    });
    const data = page.items.filter(item => !used.some(row => row.storagePath === item.storagePath))
      .map(item => ({ objectId: item.object }));
    res.json({ success: true, data, next: page.next });
  });
  router.post('/upload', guards.create, raw({ type: 'image/*', limit: '5mb', inflate: false }), async (req,res) => {
    const { productId } = productParams.parse(req.params);
    const { ext } = z.object({ ext: z.enum(['jpeg','jpg','webp','png','avif']) }).strict().parse(req.query);
    const actor = productActor(req);
    await requireProduct(productId);
    const bytes = await encodeImage(req.body, req.get('content-type') ?? '', ext);
    const file = await upload(productId, bytes);
    // Failed SQL commits leave a private, unreferenced object for reviewed cleanup.
    const data = await imageService.create(productId, { ...file, isActive: true, isPrimary: false }, actor);
    res.status(201).json({ success: true, data });
  });
  router.delete('/orphans/:objectId', guards.delete, async (req,res) => {
    const { productId, objectId } = productParams.extend({ objectId: z.string().regex(uuid) }).parse(req.params);
    await writeChild(productId, async transaction => {
      const storagePath = objectKey(productId,objectId);
      if (await ProductImage.count({ where: { storagePath }, transaction })) {
        throw new ProductServiceError(409, 'OBJECT_IN_USE', 'Object is still referenced');
      }
      await auditService.log({ ...productActor(req), entity: 'PRODUCT_IMAGE', entityId: objectId,
        action: 'PRODUCT_IMAGE_ORPHAN_REMOVAL_REQUESTED', metadata: { productId } }, transaction);
    });
    await removeObject(productId, objectId, true);
    res.json({ success: true, data: { objectId } });
  });
}

export const mediaRouter = Router();
const missing = () => new ProductServiceError(404, 'IMAGE_NOT_FOUND', 'Image unavailable');
mediaRouter.get('/:kind/:filename', async (req,res,next) => {
  const { kind, filename } = req.params;
  if (!['media','demo-images'].includes(kind)) return next();
  const demo = kind === 'demo-images' && env.NODE_ENV === 'development';
  const key = filename.slice(0,-5);
  if (!filename.endsWith('.webp') || !(demo ? /^lsg-demo-[a-z0-9-]{1,48}-[12]$/.test(key) :
    kind === 'media' && uuid.test(key))) throw missing();
  const [row] = await sequelize.query<{ product_id: string; storage_path: string | null }>(
    `SELECT i.product_id,i.storage_path FROM public.product_images i JOIN (${visible(false)}) p
       ON p.id=i.product_id WHERE i.url=$url AND i.is_active LIMIT 1`,
    { bind: { url: '/api/v1/public/' + kind + '/' + filename }, type: QueryTypes.SELECT });
  if (!row || (!demo && row.storage_path !== objectKey(row.product_id,key))) throw missing();
  const bytes = demo ? await placeholder(key) : await readObject(row.product_id,key);
  res.set('Cross-Origin-Resource-Policy','cross-origin').set('Cache-Control','private, no-store')
    .type('image/webp').send(bytes);
});

async function placeholder(key: string) {
  const color = key.endsWith('1') ? '#ffb144' : '#67e6d3';
  // Only fixed artwork and a server-validated alphanumeric key. Never accept SVG uploads.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="480">
    <rect width="720" height="480" fill="#101820"/><path d="M0 0H720V12H0Z" fill="${color}"/>
    <g fill="none" stroke="${color}" stroke-width="10" transform="translate(360 169)">
    <circle r="84"/><circle r="58" stroke-dasharray="14 7"/><circle r="24"/></g>
    <g font-family="sans-serif" text-anchor="middle" fill="white">
    <text x="360" y="327" font-size="31">LOS SANTOS GARAGE</text>
    <text x="360" y="376" font-size="24" fill="${color}">${key.toUpperCase()}</text>
    <text x="360" y="428" font-size="18">DEMO · IMAGEN PROVISIONAL</text></g></svg>`;
  return sharp(Buffer.from(svg)).webp().toBuffer();
}
