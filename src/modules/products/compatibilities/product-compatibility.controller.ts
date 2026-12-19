import type { RequestHandler } from 'express';
import { productActor } from '../shared/product-audit';
import { productParams } from '../shared/product-child';
import { changeActiveStatusSchema } from '../shared/product-service.utils';
import { compatibilityService as service } from './product-compatibility.service';
import {
  compatibilityParams, compatibilityQuerySchema, createProductCompatibilitySchema,
  updateProductCompatibilitySchema, verifyProductCompatibilitySchema,
} from './product-compatibility.schema';

export const compatibilityController = {
  async list(req, res) {
    const { productId } = productParams.parse(req.params);
    const result = await service.list(productId, compatibilityQuerySchema.parse(req.query));
    res.json({ success: true, ...result });
  },
  async create(req, res) {
    const { productId } = productParams.parse(req.params);
    const data = await service.create(productId, createProductCompatibilitySchema.parse(req.body), productActor(req));
    res.status(201).json({ success: true, data });
  },
  async update(req, res) {
    const { productId, compatibilityId } = compatibilityParams.parse(req.params);
    const data = await service.update(productId, compatibilityId, updateProductCompatibilitySchema.parse(req.body), productActor(req));
    res.json({ success: true, data });
  },
  async status(req, res) {
    const { productId, compatibilityId } = compatibilityParams.parse(req.params);
    const { isActive } = changeActiveStatusSchema.parse(req.body);
    const data = await service.status(productId, compatibilityId, isActive, productActor(req));
    res.json({ success: true, data });
  },
  async verify(req, res) {
    const { productId, compatibilityId } = compatibilityParams.parse(req.params);
    const data = await service.verify(productId, compatibilityId, verifyProductCompatibilitySchema.parse(req.body), productActor(req));
    res.json({ success: true, data });
  },
  async remove(req, res) {
    const { productId, compatibilityId } = compatibilityParams.parse(req.params);
    const data = await service.remove(productId, compatibilityId, productActor(req));
    res.json({ success: true, data });
  },
} satisfies Record<string, RequestHandler>;
