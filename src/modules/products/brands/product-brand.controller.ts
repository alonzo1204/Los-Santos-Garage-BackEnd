import { productActor } from '../shared/product-audit';

import type {
    Request,
    Response,
    NextFunction,
} from 'express';

import {
    productBrandService,
} from './product-brand.service';

import {
    createProductBrandSchema,
    updateProductBrandSchema,
} from './product-brand.schema';

import {
    catalogListQuerySchema,
    idParamsSchema,
    changeActiveStatusSchema,
} from '../shared/product-service.utils';

export class ProductBrandController {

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
                catalogListQuerySchema.parse(req.query);

            const result =
                await productBrandService.findAll(query);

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

            const brand =
                await productBrandService.findById(id);

            res.status(200).json({
                success: true,
                data: brand,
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
                createProductBrandSchema.parse(req.body);

            const brand =
                await productBrandService.create(input, productActor(req));

            res.status(201).json({
                success: true,
                message: 'Product brand created successfully',
                data: brand,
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
                updateProductBrandSchema.parse(req.body);

            const brand =
                await productBrandService.update(id, input, productActor(req));

            res.status(200).json({
                success: true,
                message: 'Product brand updated successfully',
                data: brand,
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
                changeActiveStatusSchema.parse(req.body);

            const brand =
                await productBrandService.changeStatus(
                    id,
                    isActive,
                    productActor(req)
                );

            res.status(200).json({
                success: true,
                message: 'Product brand status updated',
                data: brand,
            });
        } catch (error) {
            next(error);
        }
    };
}

export const productBrandController =
    new ProductBrandController();
