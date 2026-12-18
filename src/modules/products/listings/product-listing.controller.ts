import type { RequestHandler } from 'express';
import { productActor } from '../shared/product-audit';
import { idParamsSchema } from '../shared/product-service.utils';
import {
  createProductListingSchema, listingQuerySchema, listingStatusSchema, updateProductListingSchema,
} from './product-listing.schema';
import { productListingService as service } from './product-listing.service';

export const productListingController = {
  async findAll(req, res) {
    const { items, pagination } = await service.findAll(listingQuerySchema.parse(req.query));
    res.json({ success: true, data: items, pagination });
  },
  async findById(req, res) {
    const data = await service.findById(idParamsSchema.parse(req.params).id);
    res.json({ success: true, data });
  },
  async create(req, res) {
    const data = await service.create(createProductListingSchema.parse(req.body), productActor(req));
    res.status(201).json({ success: true, data });
  },
  async update(req, res) {
    const { id } = idParamsSchema.parse(req.params);
    const data = await service.update(id, updateProductListingSchema.parse(req.body), productActor(req));
    res.json({ success: true, data });
  },
  async transition(req, res) {
    const { id } = idParamsSchema.parse(req.params);
    const { action } = listingStatusSchema.parse(req.body);
    const data = await service.transition(id, action, productActor(req));
    res.json({ success: true, data });
  },
} satisfies Record<string, RequestHandler>;
