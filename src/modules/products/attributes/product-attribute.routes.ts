import { Router } from 'express';
import type { ProductCatalogRouteGuards } from '../catalog/product.routes';
import { attributeController as controller } from './product-attribute.controller';

export function createAttributeRouter(guards: ProductCatalogRouteGuards) {
  const router = Router({ mergeParams: true });
  router.use(guards.authenticate);
  router.get('/', guards.read, controller.list);
  router.post('/', guards.create, controller.create);
  router.patch('/:attributeId', guards.update, controller.update);
  router.delete('/:attributeId', guards.delete, controller.remove);
  return router;
}
