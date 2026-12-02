
import { Router } from 'express';

import { authenticate } from '../../middlewares/auth.middleware';

import {
    requirePermissions,
} from '../../middlewares/permission.middleware';

import {
    PERMISSIONS,
} from '../../shared/constants/permissions';

import {
    catalogResources,
} from './shared/motorcycle.config';

import {
    listCatalog,
    getCatalogById,
    createCatalog,
    updateCatalog,
    deactivateCatalog,
} from './shared/motorcycle.controller';

const router = Router();

router.use(authenticate);

for (const resource of catalogResources) {

    router.get(
        `/${resource}`,
        requirePermissions(PERMISSIONS.MOTORCYCLES_READ),
        listCatalog(resource)
    );

    router.get(
        `/${resource}/:id`,
        requirePermissions(PERMISSIONS.MOTORCYCLES_READ),
        getCatalogById(resource)
    );

    router.post(
        `/${resource}`,
        requirePermissions(PERMISSIONS.MOTORCYCLES_MANAGE),
        createCatalog(resource)
    );

    router.patch(
        `/${resource}/:id`,
        requirePermissions(PERMISSIONS.MOTORCYCLES_MANAGE),
        updateCatalog(resource)
    );

    router.delete(
        `/${resource}/:id`,
        requirePermissions(PERMISSIONS.MOTORCYCLES_MANAGE),
        deactivateCatalog(resource)
    );
}

export default router;
