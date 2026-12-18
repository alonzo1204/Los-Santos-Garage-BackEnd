import type { RequestHandler } from 'express';
import { childQuery, productParams } from '../shared/product-child';
import { uuidSchema } from '../shared/product-common.schema';
import { productActor } from '../shared/product-audit';
import { changeActiveStatusSchema } from '../shared/product-service.utils';
import { createProductImageSchema, updateProductImageSchema, primaryImageSchema } from './product-image.schema';
import { imageService as service } from './product-image.service';

const params = productParams.extend({ imageId: uuidSchema });

export const imageController = {
  async list(req, res) {
    const { productId } = productParams.parse(req.params);
    const result = await service.list(productId, childQuery.parse(req.query));
    res.json({ success: true, ...result });
  },
  async create(req, res) {
    const { productId } = productParams.parse(req.params);
    const data = await service.create(productId, createProductImageSchema.parse(req.body), productActor(req));
    res.status(201).json({ success: true, data });
  },
  async update(req, res) {
    const { productId, imageId } = params.parse(req.params);
    const data = await service.update(productId, imageId, updateProductImageSchema.parse(req.body), productActor(req));
    res.json({ success: true, data });
  },
  async primary(req, res) {
    const { productId, imageId } = params.parse(req.params);
    const { isPrimary } = primaryImageSchema.parse(req.body);
    const data = await service.primary(productId, imageId, isPrimary, productActor(req));
    res.json({ success: true, data });
  },
  async status(req, res) {
    const { productId, imageId } = params.parse(req.params);
    const { isActive } = changeActiveStatusSchema.parse(req.body);
    const data = await service.status(productId, imageId, isActive, productActor(req));
    res.json({ success: true, data });
  },
  async remove(req, res) {
    const { productId, imageId } = params.parse(req.params);
    const data = await service.remove(productId, imageId, productActor(req));
    res.json({ success: true, data });
  },
} satisfies Record<string, RequestHandler>;
