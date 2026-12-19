import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { catalogSchema, motorcycleSchema, pageSchema, relatedSchema, slugSchema } from './public-product.schema';
import { publicCatalog, type View } from './public-product.service';

const router = Router();
const detailSchema = z.object({}).strict().transform(() => ({ page: 1, limit: 1 }));
const featuredSchema = catalogSchema.refine(q => q.isFeatured !== false, 'Featured route requires isFeatured=true');
const schemas = {
  catalog: catalogSchema, featured: featuredSchema, categories: pageSchema, brands: pageSchema,
  detail: detailSchema, compatibilities: motorcycleSchema, related: relatedSchema,
};
function read(view: View): RequestHandler {
  return async (req, res) => {
    const slug = req.params.slug === undefined ? undefined : slugSchema.parse(req.params.slug);
    const result = await publicCatalog(view, schemas[view].parse(req.query), slug);
    res.json({ success: true, ...result });
  };
}
router.get('/', read('catalog'));
router.get('/featured', read('featured'));
router.get('/categories', read('categories'));
router.get('/brands', read('brands'));
// A product can itself be named "by-slug". Its child resources take priority.
router.get('/:slug/compatibilities', read('compatibilities'));
router.get('/:slug/related', read('related'));
router.get('/by-slug/:slug', read('detail'));
router.get('/:slug', read('detail'));
export default router;
