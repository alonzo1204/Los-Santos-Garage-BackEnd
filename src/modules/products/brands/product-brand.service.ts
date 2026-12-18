import { auditReference, type ProductActor } from '../shared/product-audit';
import { Product } from '../../../database/models/product.model';
import { sequelize } from '../../../config/database';
import { Transaction } from 'sequelize';

import {
    Op,
    UniqueConstraintError,
} from 'sequelize';

import type {
    WhereOptions,
    OrderItem,
    InferAttributes,
} from 'sequelize';

import {
    ProductBrand,
} from '../../../database/models/product-brand.model';

import type {
    CreateProductBrandInput,
    UpdateProductBrandInput,
} from './product-brand.schema';

import {
    getPagination,
    buildPaginationMeta,
    generateProductSlug,
    escapeLikePattern,
} from '../shared/product-service.utils';

import type {
    CatalogListQuery,
} from '../shared/product-service.utils';

import {
    ProductServiceError,
} from '../shared/product-service.error';

export class ProductBrandService {

    // ========================================
    // FIND ALL
    // ========================================


    async findAll(query: CatalogListQuery) {
        const where: WhereOptions<
            InferAttributes<ProductBrand>
        > = {};

        if (query.isActive !== undefined) {
            where.isActive = query.isActive;
        }

        if (query.search) {
            const search = `%${escapeLikePattern(
                query.search
            )}%`;

            Object.assign(where, {
                [Op.or]: [
                    {
                        name: {
                            [Op.iLike]: search,
                        },
                    },
                    {
                        slug: {
                            [Op.iLike]: search,
                        },
                    },
                ],
            });
        }

        const orders: Record<
            CatalogListQuery['sortBy'],
            OrderItem[]
        > = {
            name_asc: [['name', 'ASC']],
            name_desc: [['name', 'DESC']],
            newest: [['createdAt', 'DESC']],
            oldest: [['createdAt', 'ASC']],
        };

        const { rows, count } =
            await ProductBrand.findAndCountAll({
                where,
                ...getPagination(query),
                order: [
                    ...orders[query.sortBy],
                    ['id', 'ASC'],
                ],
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

    async findById(id: string): Promise<ProductBrand> {
        const brand = await ProductBrand.findByPk(id);

        if (!brand) {
            throw new ProductServiceError(
                404,
                'PRODUCT_BRAND_NOT_FOUND',
                'Product brand not found'
            );
        }

        return brand;
    }

    // ========================================
    // CREATE
    // ========================================

    async create(
        input: CreateProductBrandInput,
        actor: ProductActor
    ): Promise<ProductBrand> {
        const slug = generateProductSlug(input.name);

        try {
            return await sequelize.transaction(async (transaction) => {
                const brand = await ProductBrand.create({
                    name: input.name,
                    slug,

                    countryCode: input.countryCode ?? null,
                    logoUrl: input.logoUrl ?? null,
                    websiteUrl: input.websiteUrl ?? null,
                    description: input.description ?? null,

                    isActive: input.isActive ?? true,
                }, { transaction });
                await auditReference(actor, transaction, 'PRODUCT_BRAND', brand);
                return brand;
            });
        } catch (error) {
            this.handleUniqueError(error);
        }
    }

    // ========================================
    // UPDATE
    // ========================================

    async update(
        id: string,
        input: UpdateProductBrandInput,
        actor: ProductActor
    ): Promise<ProductBrand> {
        try {
            return await sequelize.transaction({
                isolationLevel: Transaction.ISOLATION_LEVELS.SERIALIZABLE,
            }, async (transaction) => {
                const brand = await ProductBrand.findByPk(id, {
                    transaction,
                    lock: transaction.LOCK.UPDATE,
                });
                if (!brand) {
                    throw new ProductServiceError(404, 'PRODUCT_BRAND_NOT_FOUND', 'Product brand not found');
                }
                if (input.isActive === false && await Product.findOne({
                    attributes: ['id'],
                    where: { brandId: id, isActive: true },
                    transaction,
                })) {
                    throw new ProductServiceError(409, 'PRODUCT_BRAND_HAS_ACTIVE_PRODUCTS',
                        'Deactivate or move active products first');
                }
                const previous = brand.isActive;
                await brand.update(input, { transaction });
                await auditReference(actor, transaction, 'PRODUCT_BRAND', brand, {
                    previous,
                    fields: Object.keys(input),
                });
                return brand;
            });
        } catch (error) {
            this.handleUniqueError(error);
        }
    }

    // ========================================
    // CHANGE STATUS
    // ========================================

    async changeStatus(
        id: string,
        isActive: boolean,
        actor: ProductActor
    ): Promise<ProductBrand> {
        return this.update(id, { isActive }, actor);
    }

    // ========================================
    // ERROR HANDLER
    // ========================================

    private handleUniqueError(
        error: unknown
    ): never {
        if (error instanceof UniqueConstraintError) {
            throw new ProductServiceError(
                409,
                'PRODUCT_BRAND_ALREADY_EXISTS',
                'A product brand with this unique value already exists'
            );
        }

        throw error;
    }
}

export const productBrandService =
    new ProductBrandService();
