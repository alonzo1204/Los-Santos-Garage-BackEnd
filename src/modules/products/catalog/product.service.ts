
import {
    Op,
    UniqueConstraintError,
    ForeignKeyConstraintError,
} from 'sequelize';

import type {
    WhereOptions,
    OrderItem,
    InferAttributes,
} from 'sequelize';

// ========================================
// MODELS
// ========================================

import {
    Product,
} from '../../../database/models/product.model';

import {
    ProductBrand,
} from '../../../database/models/product-brand.model';

import {
    Category,
} from '../../../database/models/category.model';

import {
    ProductIdentifier,
} from '../../../database/models/product-identifier.model';

// ========================================
// TYPES
// ========================================

import type {
    CreateProductInput,
    UpdateProductInput,
    ProductCatalogQuery,
} from './product.schema';

// ========================================
// UTILITIES
// ========================================

import {
    getPagination,
    buildPaginationMeta,
    generateProductSlug,
    escapeLikePattern,
} from '../shared/product-service.utils';

import {
    normalizeSku,
    normalizeIdentifier,
} from '../shared/product.utils';

import {
    ProductServiceError,
} from '../shared/product-service.error';

// ========================================
// SERVICE
// ========================================

export class ProductService {

    // ========================================
    // FIND ALL
    // ========================================

    async findAll(query: ProductCatalogQuery) {

        const where: WhereOptions<
            InferAttributes<Product>
        > = {};

        // ========================================
        // FILTERS
        // ========================================

        if (query.brandId !== undefined) {
            where.brandId = query.brandId;
        }

        if (query.categoryId !== undefined) {
            where.categoryId = query.categoryId;
        }

        if (query.productType !== undefined) {
            where.productType = query.productType;
        }

        if (query.compatibilityType !== undefined) {
            where.compatibilityType =
                query.compatibilityType;
        }

        if (query.condition !== undefined) {
            where.condition = query.condition;
        }

        if (query.unitOfMeasure !== undefined) {
            where.unitOfMeasure =
                query.unitOfMeasure;
        }

        if (query.isActive !== undefined) {
            where.isActive = query.isActive;
        }

        // ========================================
        // SEARCH
        // ========================================

        if (query.search) {

            const search =
                `%${escapeLikePattern(query.search)}%`;

            const normalized =
                normalizeIdentifier(query.search);

            const matchingIdentifiers =
                normalized.length > 0
                    ? await ProductIdentifier.findAll({
                        attributes: ['productId'],
                        where: {
                            normalizedValue: {
                                [Op.iLike]:
                                    `%${escapeLikePattern(
                                        normalized
                                    )}%`,
                            },
                        },
                        group: ['productId'],
                    })
                    : [];

            const matchingProductIds =
                matchingIdentifiers.map(
                    (identifier) => identifier.productId
                );

            Object.assign(where, {
                [Op.or]: [
                    {
                        name: {
                            [Op.iLike]: search,
                        },
                    },
                    {
                        sku: {
                            [Op.iLike]: search,
                        },
                    },
                    {
                        slug: {
                            [Op.iLike]: search,
                        },
                    },
                    {
                        id: {
                            [Op.in]: matchingProductIds,
                        },
                    },
                ],
            });
        }

        // ========================================
        // SORTING
        // ========================================

        const orders: Record<
            ProductCatalogQuery['sortBy'],
            OrderItem[]
        > = {
            name_asc: [['name', 'ASC']],
            name_desc: [['name', 'DESC']],
            sku_asc: [['sku', 'ASC']],
            sku_desc: [['sku', 'DESC']],
            newest: [['createdAt', 'DESC']],
            oldest: [['createdAt', 'ASC']],
            updated: [['updatedAt', 'DESC']],
        };

        // ========================================
        // QUERY
        // ========================================

        const { rows, count } =
            await Product.findAndCountAll({
                where,

                include: [
                    {
                        model: ProductBrand,
                        as: 'brand',
                        attributes: [
                            'id',
                            'name',
                            'slug',
                            'isActive',
                        ],
                        required: false,
                    },
                    {
                        model: Category,
                        as: 'category',
                        attributes: [
                            'id',
                            'name',
                            'slug',
                            'isActive',
                        ],
                        required: false,
                    },
                ],

                ...getPagination(query),

                order: [
                    ...orders[query.sortBy],
                    ['id', 'ASC'],
                ],

                distinct: true,
            });

        return {
            items: rows,

            pagination: buildPaginationMeta(
                count,
                query
            ),
        };
    }

    // ========================================
    // FIND BY ID
    // ========================================

    async findById(id: string): Promise<Product> {

        const product = await Product.findByPk(id, {
            include: [
                {
                    model: ProductBrand,
                    as: 'brand',
                },
                {
                    model: Category,
                    as: 'category',
                },
                {
                    model: ProductIdentifier,
                    as: 'identifiers',
                },
            ],
        });

        if (!product) {
            throw new ProductServiceError(
                404,
                'PRODUCT_NOT_FOUND',
                'Product not found'
            );
        }

        return product;
    }

    // ========================================
    // CREATE
    // ========================================

    async create(
        input: CreateProductInput
    ): Promise<Product> {

        await this.validateBrand(input.brandId);

        await this.validateCategory(input.categoryId);

        const sku = normalizeSku(input.sku);

        const slug = generateProductSlug(
            `${input.name}-${sku}`
        ).slice(0, 250).replace(/-+$/, '');

        try {

            const product = await Product.create({

                brandId: input.brandId ?? null,

                categoryId: input.categoryId,

                sku,

                name: input.name,

                slug,

                productType:
                    input.productType ?? 'PART',

                compatibilityType:
                    input.compatibilityType ?? 'UNVERIFIED',

                condition:
                    input.condition ?? 'NEW',

                unitOfMeasure:
                    input.unitOfMeasure ?? 'UNIT',

                description:
                    input.description ?? null,

                internalNotes:
                    input.internalNotes ?? null,

                weightGrams:
                    input.weightGrams ?? null,

                lengthMm:
                    input.lengthMm ?? null,

                widthMm:
                    input.widthMm ?? null,

                heightMm:
                    input.heightMm ?? null,

                isActive:
                    input.isActive ?? true,
            });

            return this.findById(product.id);

        } catch (error) {
            this.handleDatabaseError(error);
        }
    }

    // ========================================
    // UPDATE
    // ========================================

    async update(
        id: string,
        input: UpdateProductInput
    ): Promise<Product> {

        const product = await this.findById(id);

        if (
            input.brandId !== undefined &&
            input.brandId !== product.brandId
        ) {
            await this.validateBrand(input.brandId);
        }

        if (
            input.categoryId !== undefined &&
            input.categoryId !== product.categoryId
        ) {
            await this.validateCategory(
                input.categoryId
            );
        }

        const updateData = {
            ...input,
        };

        if (input.sku !== undefined) {
            updateData.sku = normalizeSku(input.sku);
        }

        try {

            await product.update(updateData);

            return this.findById(id);

        } catch (error) {
            this.handleDatabaseError(error);
        }
    }

    // ========================================
    // CHANGE STATUS
    // ========================================

    async changeStatus(
        id: string,
        isActive: boolean
    ): Promise<Product> {

        const product = await this.findById(id);

        if (isActive) {
            await this.validateBrand(product.brandId);

            await this.validateCategory(
                product.categoryId
            );
        }

        await product.update({
            isActive,
        });

        return this.findById(id);
    }

    // ========================================
    // SOFT DELETE
    // ========================================

    async deactivate(
        id: string
    ): Promise<Product> {

        return this.changeStatus(id, false);
    }

    // ========================================
    // VALIDATE BRAND
    // ========================================

    private async validateBrand(
        brandId?: string | null
    ): Promise<void> {

        if (!brandId) {
            return;
        }

        const brand =
            await ProductBrand.findByPk(brandId);

        if (!brand) {
            throw new ProductServiceError(
                404,
                'PRODUCT_BRAND_NOT_FOUND',
                'Product brand not found'
            );
        }

        if (!brand.isActive) {
            throw new ProductServiceError(
                409,
                'PRODUCT_BRAND_INACTIVE',
                'Product brand is inactive'
            );
        }
    }

    // ========================================
    // VALIDATE CATEGORY
    // ========================================

    private async validateCategory(
        categoryId: string
    ): Promise<void> {

        const category =
            await Category.findByPk(categoryId);

        if (!category) {
            throw new ProductServiceError(
                404,
                'CATEGORY_NOT_FOUND',
                'Category not found'
            );
        }

        if (!category.isActive) {
            throw new ProductServiceError(
                409,
                'CATEGORY_INACTIVE',
                'Category is inactive'
            );
        }
    }

    // ========================================
    // DATABASE ERROR HANDLER
    // ========================================

    private handleDatabaseError(
        error: unknown
    ): never {

        if (error instanceof UniqueConstraintError) {

            throw new ProductServiceError(
                409,
                'PRODUCT_ALREADY_EXISTS',
                'A product with this unique value already exists'
            );
        }

        if (
            error instanceof ForeignKeyConstraintError
        ) {
            throw new ProductServiceError(
                409,
                'INVALID_PRODUCT_REFERENCE',
                'A product reference is invalid'
            );
        }

        throw error;
    }
}

// ========================================
// SERVICE INSTANCE
// ========================================

export const productService =
    new ProductService();
