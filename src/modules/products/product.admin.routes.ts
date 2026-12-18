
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

    brands: productGuards,

    categories: {
        authenticate,
        read: requirePermissions(PERMISSIONS.CATEGORIES_READ),
        create: requirePermissions(PERMISSIONS.CATEGORIES_MANAGE),
        update: requirePermissions(PERMISSIONS.CATEGORIES_MANAGE),
    },

    catalog: productGuards,

    identifiers: productGuards,
});

export default router;
