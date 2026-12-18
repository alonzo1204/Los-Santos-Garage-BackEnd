import { productActor } from '../shared/product-audit';

import type {
    Request,
    Response,
    NextFunction,
} from 'express';

import {
    productService,
} from './product.service';

import {
    createProductSchema,
    updateProductSchema,
    productCatalogQuerySchema,
} from './product.schema';

import {
    idParamsSchema,
    changeActiveStatusSchema,
} from '../shared/product-service.utils';

export class ProductController {

    // ========================================
    // FIND ALL
    // ========================================

    findAll = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {

        try {

            const query =
                productCatalogQuerySchema.parse(
                    req.query
                );

            const result =
                await productService.findAll(query);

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

            const { id } =
                idParamsSchema.parse(req.params);

            const product =
                await productService.findById(id);

            res.status(200).json({
                success: true,
                data: product,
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

            const input =
                createProductSchema.parse(req.body);

            const product =
                await productService.create(input, productActor(req));

            res.status(201).json({
                success: true,
                message: 'Product created successfully',
                data: product,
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

            const { id } =
                idParamsSchema.parse(req.params);

            const input =
                updateProductSchema.parse(req.body);

            const product =
                await productService.update(id, input, productActor(req));

            res.status(200).json({
                success: true,
                message: 'Product updated successfully',
                data: product,
            });

        } catch (error) {
            next(error);
        }
    };

    // ========================================
    // CHANGE STATUS
    // ========================================

    changeStatus = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {

        try {

            const { id } =
                idParamsSchema.parse(req.params);

            const { isActive } =
                changeActiveStatusSchema.parse(
                    req.body
                );

            const product =
                await productService.changeStatus(
                    id,
                    isActive,
                    productActor(req)
                );

            res.status(200).json({
                success: true,
                message: 'Product status updated',
                data: product,
            });

        } catch (error) {
            next(error);
        }
    };

    // ========================================
    // DEACTIVATE
    // ========================================

    deactivate = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {

        try {

            const { id } =
                idParamsSchema.parse(req.params);

            const product =
                await productService.deactivate(id, productActor(req));

            res.status(200).json({
                success: true,
                message: 'Product deactivated successfully',
                data: product,
            });

        } catch (error) {
            next(error);
        }
    };
}

export const productController =
    new ProductController();
