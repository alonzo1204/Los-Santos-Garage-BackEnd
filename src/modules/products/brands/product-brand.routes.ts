
import { Router } from 'express';

import type {
    RequestHandler,
} from 'express';

import {
    productBrandController,
} from './product-brand.controller';

export interface ProductBrandRouteGuards {
    authenticate: RequestHandler;
    read: RequestHandler;
    create: RequestHandler;
    update: RequestHandler;
}

export const createProductBrandRouter = (
    guards: ProductBrandRouteGuards
): Router => {
    const router = Router();

    router.use(guards.authenticate);

    router.get(
        '/',
        guards.read,
        productBrandController.findAll
    );

    router.get(
        '/:id',
        guards.read,
        productBrandController.findById
    );

    router.post(
        '/',
        guards.create,
        productBrandController.create
    );

    router.patch(
        '/:id',
        guards.update,
        productBrandController.update
    );

    router.patch(
        '/:id/status',
        guards.update,
        productBrandController.changeStatus
    );

    return router;
};
