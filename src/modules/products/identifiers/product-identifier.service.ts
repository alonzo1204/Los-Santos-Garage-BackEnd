import { auditService } from '../../audit/audit.service';
import type { ProductActor } from '../shared/product-audit';

import {
    Op,
    UniqueConstraintError,
} from 'sequelize';

import type {
    Transaction,
    WhereOptions,
    OrderItem,
    InferAttributes,
} from 'sequelize';

// ========================================
// DATABASE
// ========================================

import {
    sequelize,
} from '../../../config/database';

// ========================================
// MODELS
// ========================================

import {
    Product,
} from '../../../database/models/product.model';

import {
    ProductIdentifier,
} from '../../../database/models/product-identifier.model';

// ========================================
// TYPES
// ========================================

import type {
    IdentifierType,
} from '../shared/product.constants';

import type {
    CreateProductIdentifierInput,
    UpdateProductIdentifierInput,
    ProductIdentifierQuery,
} from './product-identifier.schema';

// ========================================
// UTILITIES
// ========================================

import {
    normalizeIdentifier,
} from '../shared/product.utils';

import {
    getPagination,
    buildPaginationMeta,
    escapeLikePattern,
} from '../shared/product-service.utils';

import {
    ProductServiceError,
} from '../shared/product-service.error';

// ========================================
// SERVICE
// ========================================

export class ProductIdentifierService {

    // ========================================
    // FIND ALL
    // ========================================

    async findAll(
        productId: string,
        query: ProductIdentifierQuery
    ) {

        await this.ensureProductExists(productId);

        const where: WhereOptions<
            InferAttributes<ProductIdentifier>
        > = {
            productId,
        };

        if (query.identifierType !== undefined) {
            where.identifierType =
                query.identifierType;
        }

        if (query.isPrimary !== undefined) {
            where.isPrimary = query.isPrimary;
        }

        // ========================================
        // SEARCH
        // ========================================

        if (query.search) {

            const search =
                `%${escapeLikePattern(query.search)}%`;

            const normalized =
                normalizeIdentifier(query.search);

            const conditions: WhereOptions<
                InferAttributes<ProductIdentifier>
            >[] = [
                    {
                        value: {
                            [Op.iLike]: search,
                        },
                    },
                    {
                        manufacturer: {
                            [Op.iLike]: search,
                        },
                    },
                ];

            if (normalized.length > 0) {

                conditions.push({
                    normalizedValue: {
                        [Op.iLike]:
                            `%${escapeLikePattern(
                                normalized
                            )}%`,
                    },
                });
            }

            Object.assign(where, {
                [Op.or]: conditions,
            });
        }

        // ========================================
        // SORTING
        // ========================================

        const orders: Record<
            ProductIdentifierQuery['sortBy'],
            OrderItem[]
        > = {

            newest: [
                ['createdAt', 'DESC'],
            ],

            oldest: [
                ['createdAt', 'ASC'],
            ],

            value_asc: [
                ['value', 'ASC'],
            ],

            value_desc: [
                ['value', 'DESC'],
            ],

            type_asc: [
                ['identifierType', 'ASC'],
            ],
        };

        // ========================================
        // QUERY
        // ========================================

        const { rows, count } =
            await ProductIdentifier.findAndCountAll({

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

    async findById(
        productId: string,
        identifierId: string,
        transaction?: Transaction
    ): Promise<ProductIdentifier> {

        const identifier =
            await ProductIdentifier.findOne({

                where: {
                    id: identifierId,
                    productId,
                },

                ...(transaction
                    ? { transaction }
                    : {}),
            });

        if (!identifier) {

            throw new ProductServiceError(
                404,
                'PRODUCT_IDENTIFIER_NOT_FOUND',
                'Product identifier not found'
            );
        }

        return identifier;
    }

    // ========================================
    // CREATE
    // ========================================

    async create(
        productId: string,
        input: CreateProductIdentifierInput,
        actor: ProductActor
    ): Promise<ProductIdentifier> {

        try {

            return await sequelize.transaction(
                async (transaction) => {

                    await this.lockProduct(
                        productId,
                        transaction
                    );

                    const normalizedValue =
                        normalizeIdentifier(
                            input.value
                        );

                    await this.ensureUniqueIdentifier(
                        productId,
                        input.identifierType,
                        normalizedValue,
                        transaction
                    );

                    const isPrimary =
                        input.isPrimary ?? false;

                    const previousPrimaryId = isPrimary
                        ? await this.clearPrimary(
                            productId,
                            input.identifierType,
                            transaction
                        )
                        : null;

                    const saved = await ProductIdentifier.create({

                        productId,

                        identifierType:
                            input.identifierType,

                        value: input.value,

                        normalizedValue,

                        manufacturer:
                            input.manufacturer ?? null,

                        isPrimary,

                    }, {
                        transaction,
                    });

                    await auditService.log({
                        ...actor,
                        action: 'PRODUCT_IDENTIFIER_CREATED',
                        entity: 'PRODUCT_IDENTIFIER',
                        entityId: saved.id,
                        metadata: {
                            productId,
                            identifierType: saved.identifierType,
                            isPrimary: saved.isPrimary,
                            previousPrimaryId,
                        },
                    }, transaction);
                    return saved;
                }
            );

        } catch (error) {
            this.handleDatabaseError(error);
        }
    }

    // ========================================
    // UPDATE
    // ========================================

    async update(
        productId: string,
        identifierId: string,
        input: UpdateProductIdentifierInput,
        actor: ProductActor
    ): Promise<ProductIdentifier> {

        try {

            return await sequelize.transaction(
                async (transaction) => {

                    await this.lockProduct(
                        productId,
                        transaction
                    );

                    const identifier =
                        await this.findById(
                            productId,
                            identifierId,
                            transaction
                        );

                    const identifierType =
                        input.identifierType ??
                        identifier.identifierType;

                    const value =
                        input.value ??
                        identifier.value;

                    const normalizedValue =
                        normalizeIdentifier(value);

                    const isPrimary =
                        input.isPrimary ??
                        identifier.isPrimary;

                    // ========================================
                    // VALIDATE DUPLICATES
                    // ========================================

                    await this.ensureUniqueIdentifier(
                        productId,
                        identifierType,
                        normalizedValue,
                        transaction,
                        identifierId
                    );

                    // ========================================
                    // PRIMARY IDENTIFIER
                    // ========================================

                    const previousPrimaryId = isPrimary
                        ? await this.clearPrimary(
                            productId,
                            identifierType,
                            transaction,
                            identifierId
                        )
                        : null;

                    // ========================================
                    // UPDATE
                    // ========================================

                    const saved = await identifier.update({

                        identifierType,

                        value,

                        normalizedValue,

                        manufacturer:
                            input.manufacturer !== undefined
                                ? input.manufacturer
                                : identifier.manufacturer,

                        isPrimary,

                    }, {
                        transaction,
                    });

                    await auditService.log({
                        ...actor,
                        action: 'PRODUCT_IDENTIFIER_UPDATED',
                        entity: 'PRODUCT_IDENTIFIER',
                        entityId: saved.id,
                        metadata: {
                            productId,
                            identifierType: saved.identifierType,
                            isPrimary: saved.isPrimary,
                            previousPrimaryId,
                        },
                    }, transaction);
                    return saved;
                }
            );

        } catch (error) {
            this.handleDatabaseError(error);
        }
    }

    // ========================================
    // DELETE
    // ========================================

    async delete(
        productId: string,
        identifierId: string,
        actor: ProductActor
    ): Promise<void> {

        await sequelize.transaction(
            async (transaction) => {

                await this.lockProduct(
                    productId,
                    transaction
                );

                const identifier =
                    await this.findById(
                        productId,
                        identifierId,
                        transaction
                    );

                await identifier.destroy({
                    transaction,
                });
                await auditService.log({
                    ...actor,
                    action: 'PRODUCT_IDENTIFIER_DELETED',
                    entity: 'PRODUCT_IDENTIFIER',
                    entityId: identifierId,
                    metadata: { productId, identifierType: identifier.identifierType, isPrimary: identifier.isPrimary },
                }, transaction);
            }
        );
    }

    // ========================================
    // VALIDATE PRODUCT
    // ========================================

    private async ensureProductExists(
        productId: string
    ): Promise<void> {

        const product =
            await Product.findByPk(productId, {
                attributes: ['id'],
            });

        if (!product) {

            throw new ProductServiceError(
                404,
                'PRODUCT_NOT_FOUND',
                'Product not found'
            );
        }
    }

    // ========================================
    // LOCK PRODUCT
    // ========================================

    private async lockProduct(
        productId: string,
        transaction: Transaction
    ): Promise<void> {

        const product =
            await Product.findByPk(productId, {

                attributes: ['id'],

                transaction,

                lock: transaction.LOCK.UPDATE,
            });

        if (!product) {

            throw new ProductServiceError(
                404,
                'PRODUCT_NOT_FOUND',
                'Product not found'
            );
        }
    }

    // ========================================
    // VALIDATE UNIQUE IDENTIFIER
    // ========================================

    private async ensureUniqueIdentifier(
        productId: string,
        identifierType: IdentifierType,
        normalizedValue: string,
        transaction: Transaction,
        excludeId?: string
    ): Promise<void> {

        const where: WhereOptions<
            InferAttributes<ProductIdentifier>
        > = {

            productId,

            identifierType,

            normalizedValue,
        };

        if (excludeId) {

            where.id = {
                [Op.ne]: excludeId,
            };
        }

        const existing =
            await ProductIdentifier.findOne({

                where,

                transaction,
            });

        if (existing) {

            throw new ProductServiceError(
                409,
                'PRODUCT_IDENTIFIER_ALREADY_EXISTS',
                'This identifier already exists for the product'
            );
        }
    }

    // ========================================
    // CLEAR PRIMARY IDENTIFIER
    // ========================================

    private async clearPrimary(
        productId: string,
        identifierType: IdentifierType,
        transaction: Transaction,
        excludeId?: string
    ): Promise<string | null> {

        const where: WhereOptions<
            InferAttributes<ProductIdentifier>
        > = {

            productId,

            identifierType,

            isPrimary: true,
        };

        if (excludeId) {

            where.id = {
                [Op.ne]: excludeId,
            };
        }

        const [, displaced] = await ProductIdentifier.update(
            { isPrimary: false },
            { where, transaction, returning: ['id'] }
        );
        return displaced[0]?.id ?? null;
    }

    // ========================================
    // DATABASE ERROR HANDLER
    // ========================================

    private handleDatabaseError(
        error: unknown
    ): never {

        if (
            error instanceof UniqueConstraintError
        ) {

            throw new ProductServiceError(
                409,
                'PRODUCT_IDENTIFIER_CONFLICT',
                'An identifier uniqueness constraint was violated'
            );
        }

        throw error;
    }
}

// ========================================
// SERVICE INSTANCE
// ========================================

export const productIdentifierService =
    new ProductIdentifierService();
