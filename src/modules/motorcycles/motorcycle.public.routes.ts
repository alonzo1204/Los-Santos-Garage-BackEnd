
import { Router } from 'express';

import {
  catalogResources,
} from './shared/motorcycle.config';

import {
  listCatalog,
  getCatalogById,
} from './shared/motorcycle.controller';

const router = Router();

for (const resource of catalogResources) {

  router.get(
    `/${resource}`,
    listCatalog(resource, true)
  );

  router.get(
    `/${resource}/:id`,
    getCatalogById(resource, true)
  );
}

export default router;
