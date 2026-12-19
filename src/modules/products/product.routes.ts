
import { Router } from 'express';
import { createCompatibilityRouter, type CompatibilityGuards } from './compatibilities/product-compatibility.routes';
import { createImageRouter } from './images/product-image.routes';
import { createAttributeRouter } from './attributes/product-attribute.routes';
import { createListingRouter, type ListingGuards } from './listings/product-listing.routes';

// ========================================
// PRODUCT BRANDS
// ========================================

import {
    createProductBrandRouter,
} from './brands/product-brand.routes';

import type {
    ProductBrandRouteGuards,
} from './brands/product-brand.routes';

// ========================================
// PRODUCT CATEGORIES
// ========================================

import {
    createCategoryRouter,
} from './categories/category.routes';

import type {
    CategoryRouteGuards,
} from './categories/category.routes';

// ========================================
// PRODUCT CATALOG
// ========================================

import {
    createProductCatalogRouter,
} from './catalog/product.routes';

import type {
    ProductCatalogRouteGuards,
} from './catalog/product.routes';

// ========================================
// PRODUCT IDENTIFIERS
// ========================================

import {
    createProductIdentifierRouter,
} from './identifiers/product-identifier.routes';

import type {
    ProductIdentifierRouteGuards,
} from './identifiers/product-identifier.routes';

// ========================================
// ADMIN ROUTE GUARDS
// ========================================

export interface ProductAdminRouteGuards {
    listings: ListingGuards;

    brands: ProductBrandRouteGuards;

    categories: CategoryRouteGuards;

    catalog: ProductCatalogRouteGuards;
    compatibilities: CompatibilityGuards;

    identifiers: ProductIdentifierRouteGuards;
}

// ========================================
// ROUTER FACTORY
// ========================================

export const createProductAdminRouter = (
    guards: ProductAdminRouteGuards
): Router => {

    const router = Router();
    router.use('/listings', createListingRouter(guards.listings));
    router.use('/:productId/images', createImageRouter(guards.catalog));
    router.use('/:productId/attributes', createAttributeRouter(guards.catalog));
    router.use('/:productId/compatibilities', createCompatibilityRouter(guards.compatibilities));

    // ========================================
    // BRANDS
    // ========================================

    router.use(
        '/brands',
        createProductBrandRouter(guards.brands)
    );

    // ========================================
    // CATEGORIES
    // ========================================

    router.use(
        '/categories',
        createCategoryRouter(guards.categories)
    );

    // ========================================
    // PRODUCT IDENTIFIERS
    // ========================================

    router.use(
        '/:productId/identifiers',
        createProductIdentifierRouter(
            guards.identifiers
        )
    );

    // ========================================
    // PRODUCT CATALOG
    // ========================================

    router.use(
        '/',
        createProductCatalogRouter(guards.catalog)
    );

    return router;
};
