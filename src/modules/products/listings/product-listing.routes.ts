import { Router, type RequestHandler } from 'express';
import { productListingController as controller } from './product-listing.controller';
import { listingStatusSchema } from './product-listing.schema';

export type ListingGuards = Record<'authenticate' | 'read' | 'create' | 'update' | 'publish' | 'archive', RequestHandler>;

export function createListingRouter(guards: ListingGuards) {
  const router = Router();
  router.use(guards.authenticate);
  router.get('/', guards.read, controller.findAll);
  router.get('/:id', guards.read, controller.findById);
  router.post('/', guards.create, controller.create);
  router.patch('/:id', guards.update, controller.update);
  router.patch('/:id/status', (req, res, next) => {
    const { action } = listingStatusSchema.parse(req.body);
    const guard = action === 'PUBLISH' || action === 'UNPUBLISH' ? guards.publish : guards.archive;
    return guard(req, res, next);
  }, controller.transition);
  router.use((_req, res) => {
    res.status(404).json({ success: false, code: 'NOT_FOUND', message: 'Route not found' });
  });
  return router;
}
