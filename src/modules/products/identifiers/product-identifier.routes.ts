
import { Router } from 'express';

import type {
    RequestHandler,
} from 'express';

import {
    productIdentifierController,
} from './product-identifier.controller';

// ========================================
// ROUTE GUARDS
// ========================================

export interface ProductIdentifierRouteGuards {

    authenticate: RequestHandler;

    read: RequestHandler;

    create: RequestHandler;

    update: RequestHandler;

    delete: RequestHandler;
}

// ========================================
// ROUTER FACTORY
// ========================================

export const createProductIdentifierRouter = (
    guards: ProductIdentifierRouteGuards
): Router => {

    const router = Router({
        mergeParams: true,
    });

    router.use(guards.authenticate);

    // ========================================
    // READ
    // ========================================

    router.get(
        '/',
        guards.read,
        productIdentifierController.findAll
    );

    router.get(
        '/:identifierId',
        guards.read,
        productIdentifierController.findById
    );

    // ========================================
    // CREATE
    // ========================================

    router.post(
        '/',
        guards.create,
        productIdentifierController.create
    );

    // ========================================
    // UPDATE
    // ========================================

    router.patch(
        '/:identifierId',
        guards.update,
        productIdentifierController.update
    );

    // ========================================
    // DELETE
    // ========================================

    router.delete(
        '/:identifierId',
        guards.delete,
        productIdentifierController.delete
    );

    return router;
};
