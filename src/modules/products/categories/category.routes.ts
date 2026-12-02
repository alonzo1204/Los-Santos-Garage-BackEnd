
import { Router } from 'express';

import type {
    RequestHandler,
} from 'express';

import {
    categoryController,
} from './category.controller';

export interface CategoryRouteGuards {
    authenticate: RequestHandler;
    read: RequestHandler;
    create: RequestHandler;
    update: RequestHandler;
}

export const createCategoryRouter = (
    guards: CategoryRouteGuards
): Router => {
    const router = Router();

    router.use(guards.authenticate);

    router.get(
        '/',
        guards.read,
        categoryController.findAll
    );

    router.get(
        '/tree',
        guards.read,
        categoryController.getTree
    );

    router.get(
        '/:id',
        guards.read,
        categoryController.findById
    );

    router.post(
        '/',
        guards.create,
        categoryController.create
    );

    router.patch(
        '/:id',
        guards.update,
        categoryController.update
    );

    router.patch(
        '/:id/status',
        guards.update,
        categoryController.changeStatus
    );

    return router;
};
