import { productActor } from '../shared/product-audit';

import type {
    Request,
    Response,
    NextFunction,
} from 'express';

import {
    productIdentifierService,
} from './product-identifier.service';

import {
    createProductIdentifierSchema,
    updateProductIdentifierSchema,
    productIdentifierQuerySchema,
    productIdentifierProductParamsSchema,
    productIdentifierParamsSchema,
} from './product-identifier.schema';

// ========================================
// CONTROLLER
// ========================================

export class ProductIdentifierController {

    // ========================================
    // FIND ALL
    // ========================================

    findAll = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {

        try {

            const { productId } =
                productIdentifierProductParamsSchema
                    .parse(req.params);

            const query =
                productIdentifierQuerySchema
                    .parse(req.query);

            const result =
                await productIdentifierService.findAll(
                    productId,
                    query
                );

            res.status(200).json({

                success: true,

                data: result.items,

                pagination: result.pagination,
            });

        } catch (error) {
            next(error);
        }
    };

    // ========================================
    // FIND BY ID
    // ========================================

    findById = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {

        try {

            const {
                productId,
                identifierId,
            } = productIdentifierParamsSchema
                .parse(req.params);

            const identifier =
                await productIdentifierService.findById(
                    productId,
                    identifierId
                );

            res.status(200).json({

                success: true,

                data: identifier,
            });

        } catch (error) {
            next(error);
        }
    };

    // ========================================
    // CREATE
    // ========================================

    create = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {

        try {

            const { productId } =
                productIdentifierProductParamsSchema
                    .parse(req.params);

            const input =
                createProductIdentifierSchema
                    .parse(req.body);

            const identifier =
                await productIdentifierService.create(
                    productId,
                    input,
                    productActor(req)
                );

            res.status(201).json({

                success: true,

                message:
                    'Product identifier created successfully',

                data: identifier,
            });

        } catch (error) {
            next(error);
        }
    };

    // ========================================
    // UPDATE
    // ========================================

    update = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {

        try {

            const {
                productId,
                identifierId,
            } = productIdentifierParamsSchema
                .parse(req.params);

            const input =
                updateProductIdentifierSchema
                    .parse(req.body);

            const identifier =
                await productIdentifierService.update(
                    productId,
                    identifierId,
                    input,
                    productActor(req)
                );

            res.status(200).json({

                success: true,

                message:
                    'Product identifier updated successfully',

                data: identifier,
            });

        } catch (error) {
            next(error);
        }
    };

    // ========================================
    // DELETE
    // ========================================

    delete = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {

        try {

            const {
                productId,
                identifierId,
            } = productIdentifierParamsSchema
                .parse(req.params);

            await productIdentifierService.delete(
                productId,
                identifierId,
                productActor(req)
            );

            res.status(200).json({

                success: true,

                message:
                    'Product identifier deleted successfully',
            });

        } catch (error) {
            next(error);
        }
    };
}

export const productIdentifierController =
    new ProductIdentifierController();
