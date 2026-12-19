
import {
    authenticate,
} from '../../middlewares/auth.middleware';

import {
    requirePermissions,
} from '../../middlewares/permission.middleware';

import {
    PERMISSIONS,
} from '../../shared/constants/permissions';

import {
    createProductAdminRouter,
} from './product.routes';

// ========================================
// SHARED PRODUCT GUARDS
// ========================================

const productGuards = {

    authenticate,

    read: requirePermissions(
        PERMISSIONS.PRODUCTS_READ
    ),

    create: requirePermissions(
        PERMISSIONS.PRODUCTS_CREATE
    ),

    update: requirePermissions(
        PERMISSIONS.PRODUCTS_UPDATE
    ),

    delete: requirePermissions(
        PERMISSIONS.PRODUCTS_DELETE
    ),
};

// ========================================
// PRODUCT ADMIN ROUTER
// ========================================

const router = createProductAdminRouter({
    listings: {
        authenticate,
        read: requirePermissions(PERMISSIONS.LISTINGS_READ),
        create: requirePermissions(PERMISSIONS.LISTINGS_CREATE),
        update: requirePermissions(PERMISSIONS.LISTINGS_UPDATE),
        publish: requirePermissions(PERMISSIONS.LISTINGS_PUBLISH),
        archive: requirePermissions(PERMISSIONS.LISTINGS_ARCHIVE),
    },

    brands: productGuards,

    categories: {
        authenticate,
        read: requirePermissions(PERMISSIONS.CATEGORIES_READ),
        create: requirePermissions(PERMISSIONS.CATEGORIES_MANAGE),
        update: requirePermissions(PERMISSIONS.CATEGORIES_MANAGE),
    },

    catalog: productGuards,
    compatibilities: {
        ...productGuards,
        verify: requirePermissions(PERMISSIONS.PRODUCTS_UPDATE, PERMISSIONS.MOTORCYCLES_MANAGE),
    },

    identifiers: productGuards,
});

export default router;
