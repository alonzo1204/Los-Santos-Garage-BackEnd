import { changeActiveStatusSchema } from '../shared/product-service.utils';

import { Router } from 'express';

import type {
    RequestHandler,
} from 'express';

import {
    productController,
} from './product.controller';

// ========================================
// ROUTE GUARDS
// ========================================

export interface ProductCatalogRouteGuards {
    authenticate: RequestHandler;
    read: RequestHandler;
    create: RequestHandler;
    update: RequestHandler;
    delete: RequestHandler;
}

// ========================================
// ROUTER FACTORY
// ========================================

export const createProductCatalogRouter = (
    guards: ProductCatalogRouteGuards
): Router => {

    const router = Router();

    router.use(guards.authenticate);

    // ========================================
    // READ
    // ========================================

    router.get(
        '/',
        guards.read,
        productController.findAll
    );

    router.get(
        '/:id',
        guards.read,
        productController.findById
    );

    // ========================================
    // CREATE
    // ========================================

    router.post(
        '/',
        guards.create,
        productController.create
    );

    // ========================================
    // UPDATE
    // ========================================

    router.patch(
        '/:id',
        guards.update,
        productController.update
    );

    // ========================================
    // CHANGE STATUS
    // ========================================

    router.patch(
        '/:id/status',
        (req, res, next) => {
            const { isActive } = changeActiveStatusSchema.parse(req.body);
            const authorize = isActive ? guards.update : guards.delete;
            return authorize(req, res, next);
        },
        productController.changeStatus
    );

    // ========================================
    // SOFT DELETE
    // ========================================

    router.delete(
        '/:id',
        guards.delete,
        productController.deactivate
    );

    return router;
};
