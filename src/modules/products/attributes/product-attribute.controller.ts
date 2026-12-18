import type { RequestHandler } from 'express';
import { childQuery, productParams } from '../shared/product-child';
import { uuidSchema } from '../shared/product-common.schema';
import { productActor } from '../shared/product-audit';
import { createProductAttributeSchema, updateProductAttributeSchema } from './product-attribute.schema';
import { attributeService as service } from './product-attribute.service';

const params = productParams.extend({ attributeId: uuidSchema });

export const attributeController = {
  async list(req, res) {
    const { productId } = productParams.parse(req.params);
    const result = await service.list(productId, childQuery.parse(req.query));
    res.json({ success: true, ...result });
  },
  async create(req, res) {
    const { productId } = productParams.parse(req.params);
    const data = await service.create(productId, createProductAttributeSchema.parse(req.body), productActor(req));
    res.status(201).json({ success: true, data });
  },
  async update(req, res) {
    const { productId, attributeId } = params.parse(req.params);
    const data = await service.update(productId, attributeId, updateProductAttributeSchema.parse(req.body), productActor(req));
    res.json({ success: true, data });
  },
  async remove(req, res) {
    const { productId, attributeId } = params.parse(req.params);
    const data = await service.remove(productId, attributeId, productActor(req));
    res.json({ success: true, data });
  },
} satisfies Record<string, RequestHandler>;
