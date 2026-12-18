import { productActor } from '../shared/product-audit';

import type {
    Request,
    Response,
    NextFunction,
} from 'express';

import {
    categoryService,
} from './category.service';

import {
    createCategorySchema,
    updateCategorySchema,
    categoryListQuerySchema,
} from './category.schema';

import {
    idParamsSchema,
    changeActiveStatusSchema,
} from '../shared/product-service.utils';

export class CategoryController {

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
                categoryListQuerySchema.parse(req.query);

            const result =
                await categoryService.findAll(query);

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
    // GET TREE
    // ========================================

    getTree = async (
        _req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const tree =
                await categoryService.getTree();

            res.status(200).json({
                success: true,
                data: tree,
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

            const category =
                await categoryService.findById(id);

            res.status(200).json({
                success: true,
                data: category,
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
                createCategorySchema.parse(req.body);

            const category =
                await categoryService.create(input, productActor(req));

            res.status(201).json({
                success: true,
                message: 'Category created successfully',
                data: category,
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
                updateCategorySchema.parse(req.body);

            const category =
                await categoryService.update(id, input, productActor(req));

            res.status(200).json({
                success: true,
                message: 'Category updated successfully',
                data: category,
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

            const category =
                await categoryService.changeStatus(
                    id,
                    isActive,
                    productActor(req)
                );

            res.status(200).json({
                success: true,
                message: 'Category status updated',
                data: category,
            });
        } catch (error) {
            next(error);
        }
    };
}

export const categoryController =
    new CategoryController();
