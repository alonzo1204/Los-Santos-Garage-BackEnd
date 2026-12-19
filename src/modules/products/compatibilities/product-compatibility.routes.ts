import { Router, type RequestHandler } from 'express';
import type { ProductCatalogRouteGuards } from '../catalog/product.routes';
import { changeActiveStatusSchema } from '../shared/product-service.utils';
import { compatibilityController as controller } from './product-compatibility.controller';

export type CompatibilityGuards = ProductCatalogRouteGuards & { verify: RequestHandler };

export function createCompatibilityRouter(guards: CompatibilityGuards) {
  const router = Router({ mergeParams: true });
  router.use(guards.authenticate);
  router.get('/', guards.read, controller.list);
  router.post('/', guards.create, controller.create);
  router.patch('/:compatibilityId', guards.update, controller.update);
  router.patch('/:compatibilityId/status', (req, res, next) => {
    const { isActive } = changeActiveStatusSchema.parse(req.body);
    return (isActive ? guards.update : guards.delete)(req, res, next);
  }, controller.status);
  router.patch('/:compatibilityId/verification', guards.verify, controller.verify);
  router.delete('/:compatibilityId', guards.delete, controller.remove);
  return router;
}
