import { Router } from 'express';
import { mountUploads } from './media.routes';
import type { ProductCatalogRouteGuards } from '../catalog/product.routes';
import { imageController as controller } from './product-image.controller';
import { changeActiveStatusSchema } from '../shared/product-service.utils';
import { createProductImageSchema } from './product-image.schema';

export function createImageRouter(guards: ProductCatalogRouteGuards) {
  const router = Router({ mergeParams: true });
  router.use(guards.authenticate);
  mountUploads(router, guards);
  router.get('/', guards.read, controller.list);
  router.post('/', guards.create, (req, res, next) => {
    if (createProductImageSchema.parse(req.body).isPrimary) return guards.update(req, res, next);
    next();
  }, controller.create);
  router.patch('/:imageId', guards.update, controller.update);
  router.patch('/:imageId/primary', guards.update, controller.primary);
  router.patch('/:imageId/status', (req, res, next) => {
    const { isActive } = changeActiveStatusSchema.parse(req.body);
    return (isActive ? guards.update : guards.delete)(req, res, next);
  }, controller.status);
  router.delete('/:imageId', guards.delete, controller.remove);
  return router;
}
