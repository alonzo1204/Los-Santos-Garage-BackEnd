
import {
    Model,
    ModelStatic,
    Op,
    WhereOptions,
    IncludeOptions,
    Transaction,
    Order,
} from 'sequelize';

import { sequelize } from '../../../config/database';

import {
    MotorcycleBrand,
    MotorcycleSegment,
    MotorcycleModel,
    MotorcycleGeneration,
    MotorcycleVariant,
} from '../../../database/models';

import { AppError } from '../../../shared/errors/app-error';
import { generateSlug } from '../../../shared/utils/slug.util';

import {
    catalogConfig,
    CatalogResource,
} from './motorcycle.config';

import type { CatalogQuery } from './motorcycle.schema';

type CatalogData = Record<string, unknown>;

class MotorcycleService {

    private getModel(resource: CatalogResource): ModelStatic<Model> {
        return catalogConfig[resource].model as unknown as ModelStatic<Model>;
    }

    // ========================================
    // RELATIONSHIPS
    // ========================================

    private getIncludes(
        resource: CatalogResource,
        publicOnly: boolean,
        query?: CatalogQuery
    ): IncludeOptions[] {

        const brandInclude: IncludeOptions = {
            model: MotorcycleBrand,
            as: 'brand',
            required: true,
            where: {
                ...(publicOnly ? { isActive: true } : {}),
                ...(query?.brandId ? { id: query.brandId } : {}),
            },
        };

        const segmentInclude: IncludeOptions = {
            model: MotorcycleSegment,
            as: 'segment',
            required: false,
            ...(publicOnly ? {
                where: { isActive: true },
            } : {}),
        };

        const modelInclude: IncludeOptions = {
            model: MotorcycleModel,
            as: 'motorcycleModel',
            required: true,

            where: {
                ...(publicOnly ? { isActive: true } : {}),
                ...(query?.modelId ? { id: query.modelId } : {}),
                ...(query?.segmentId ? { segmentId: query.segmentId } : {}),
            },

            include: [
                brandInclude,
                segmentInclude,
            ],
        };

        const generationInclude: IncludeOptions = {
            model: MotorcycleGeneration,
            as: 'generation',
            required: true,

            ...(publicOnly ? {
                where: { isActive: true },
            } : {}),

            include: [modelInclude],
        };

        switch (resource) {
            case 'models':
                return [brandInclude, segmentInclude];

            case 'generations':
                return [modelInclude];

            case 'variants':
                return [generationInclude];

            default:
                return [];
        }
    }

    // ========================================
    // LIST AND PAGINATION
    // ========================================

    async list(
        resource: CatalogResource,
        query: CatalogQuery,
        publicOnly = false
    ) {
        const model = this.getModel(resource);

        const conditions: WhereOptions[] = [];

        if (publicOnly) {
            conditions.push({ isActive: true });
        } else if (query.isActive !== undefined) {
            conditions.push({ isActive: query.isActive });
        }

        if (query.search) {
            const search = query.search.replace(
                /[\\%_]/g,
                '\\$&'
            );

            const pattern = `%${search}%`;

            conditions.push({
                [Op.or]: [
                    { name: { [Op.iLike]: pattern } },
                    { slug: { [Op.iLike]: pattern } },
                ],
            });
        }

        if (resource === 'brands') {
            if (query.featured !== undefined) {
                conditions.push({
                    isFeatured: query.featured,
                });
            }
        }

        if (resource === 'models') {
            if (query.brandId) {
                conditions.push({ brandId: query.brandId });
            }

            if (query.segmentId) {
                conditions.push({ segmentId: query.segmentId });
            }
        }

        if (resource === 'generations' && query.modelId) {
            conditions.push({ modelId: query.modelId });
        }

        if (resource === 'variants') {
            if (query.generationId) {
                conditions.push({
                    generationId: query.generationId,
                });
            }

            if (query.market) {
                conditions.push({ market: query.market });
            }

            if (query.minCc !== undefined) {
                conditions.push({
                    displacementCc: { [Op.gte]: query.minCc },
                });
            }

            if (query.maxCc !== undefined) {
                conditions.push({
                    displacementCc: { [Op.lte]: query.maxCc },
                });
            }
        }

        if (
            query.year !== undefined &&
            ['generations', 'variants'].includes(resource)
        ) {
            conditions.push({
                yearFrom: { [Op.lte]: query.year },

                [Op.or]: [
                    { yearTo: null },
                    { yearTo: { [Op.gte]: query.year } },
                ],
            });
        }

        const order: Order = resource === 'brands'
            ? [
                ['sortOrder', 'ASC'],
                ['name', 'ASC'],
                ['id', 'ASC'],
            ]
            : [
                ['name', 'ASC'],
                ['id', 'ASC'],
            ];

        const { count, rows } = await model.findAndCountAll({
            where: {
                [Op.and]: conditions,
            },

            include: this.getIncludes(
                resource,
                publicOnly,
                query
            ),

            distinct: true,

            limit: query.limit,
            offset: (query.page - 1) * query.limit,

            order,
        });

        return {
            items: rows,

            pagination: {
                page: query.page,
                limit: query.limit,
                total: count,
                totalPages: Math.ceil(count / query.limit),
                hasNextPage: query.page * query.limit < count,
                hasPreviousPage: query.page > 1,
            },
        };
    }

    // ========================================
    // FIND BY ID
    // ========================================

    async findById(
        resource: CatalogResource,
        id: string,
        publicOnly = false
    ) {
        const model = this.getModel(resource);

        const record = await model.findOne({
            where: {
                id,
                ...(publicOnly ? { isActive: true } : {}),
            },

            include: this.getIncludes(
                resource,
                publicOnly
            ),
        });

        if (!record) {
            throw new AppError(
                404,
                'Catalog record not found',
                'CATALOG_NOT_FOUND'
            );
        }

        return record;
    }

    // ========================================
    // VALIDATE PARENT RECORDS
    // ========================================

    private async requireParent(
        model: ModelStatic<Model>,
        id: unknown,
        transaction: Transaction
    ): Promise<Model> {

        if (typeof id !== 'string') {
            throw new AppError(
                400,
                'Invalid parent reference',
                'INVALID_PARENT'
            );
        }

        const parent = await model.findByPk(id, {
            transaction,
            lock: transaction.LOCK.UPDATE,
        });

        if (!parent) {
            throw new AppError(
                400,
                'Parent record not found',
                'INVALID_PARENT'
            );
        }

        return parent;
    }

    private validateYears(data: CatalogData): void {
        if (
            typeof data.yearFrom === 'number' &&
            typeof data.yearTo === 'number' &&
            data.yearTo < data.yearFrom
        ) {
            throw new AppError(
                400,
                'End year cannot precede start year',
                'INVALID_YEAR_RANGE'
            );
        }
    }

    private async validateRelations(
        resource: CatalogResource,
        data: CatalogData,
        transaction: Transaction
    ): Promise<void> {

        this.validateYears(data);

        if (resource === 'models') {
            await this.requireParent(
                MotorcycleBrand as unknown as ModelStatic<Model>,
                data.brandId,
                transaction
            );

            if (data.segmentId) {
                await this.requireParent(
                    MotorcycleSegment as unknown as ModelStatic<Model>,
                    data.segmentId,
                    transaction
                );
            }
        }

        if (resource === 'generations') {
            await this.requireParent(
                MotorcycleModel as unknown as ModelStatic<Model>,
                data.modelId,
                transaction
            );
        }

        if (resource === 'variants') {
            const generation = await this.requireParent(
                MotorcycleGeneration as unknown as ModelStatic<Model>,
                data.generationId,
                transaction
            );

            const parentStart = generation.get('yearFrom') as number;

            const parentEnd = generation.get('yearTo') as number | null;

            const variantStart = data.yearFrom as number;

            const variantEnd = data.yearTo as number | null | undefined;

            if (
                variantStart < parentStart ||
                (
                    parentEnd !== null &&
                    (
                        variantStart > parentEnd ||
                        variantEnd == null ||
                        variantEnd > parentEnd
                    )
                )
            ) {
                throw new AppError(
                    400,
                    'Variant years must be within generation years',
                    'INVALID_VARIANT_YEARS'
                );
            }
        }
    }

    // ========================================
    // CREATE
    // ========================================

    async create(
        resource: CatalogResource,
        body: unknown
    ) {
        const config = catalogConfig[resource];

        const data = config.schema.parse(body);

        const model = this.getModel(resource);

        return sequelize.transaction(async (transaction) => {

            await this.validateRelations(
                resource,
                data,
                transaction
            );

            return model.create(
                {
                    ...data,
                    slug: generateSlug(data.name),
                },
                { transaction }
            );
        });
    }

    // ========================================
    // UPDATE
    // ========================================


    async update(
        resource: CatalogResource,
        id: string,
        body: unknown
    ) {
        const config = catalogConfig[resource];

        const data = config.schema.partial().parse(body);

        if (Object.keys(data).length === 0) {
            throw new AppError(
                400,
                'No fields to update',
                'EMPTY_UPDATE'
            );
        }

        const model = this.getModel(resource);

        return sequelize.transaction(async (transaction) => {
            const record = await model.findByPk(id, {
                transaction,
                lock: transaction.LOCK.UPDATE,
            });

            if (!record) {
                throw new AppError(
                    404,
                    'Catalog record not found',
                    'CATALOG_NOT_FOUND'
                );
            }

            const current = record.get({
                plain: true,
            }) as CatalogData;

            // Explicit typing to prevent TS7053 and TS2339.
            const merged: CatalogData = {
                ...current,
                ...data,
            };

            // Parent relationships are immutable.
            const immutableKeys = [
                'brandId',
                'modelId',
                'generationId',
            ] as const;

            for (const key of immutableKeys) {
                if (
                    key in current &&
                    merged[key] !== current[key]
                ) {
                    throw new AppError(
                        409,
                        'Parent relationship cannot be changed',
                        'PARENT_CHANGE_NOT_ALLOWED'
                    );
                }
            }

            await this.validateRelations(
                resource,
                merged,
                transaction
            );

            if (resource === 'generations') {
                const variants = await MotorcycleVariant.findAll({
                    where: { generationId: id },
                    transaction,
                });

                const start = merged.yearFrom;
                const end = merged.yearTo;

                // Runtime type validation.
                if (
                    typeof start !== 'number' ||
                    (end !== null && typeof end !== 'number')
                ) {
                    throw new AppError(
                        400,
                        'Invalid generation year range',
                        'INVALID_YEAR_RANGE'
                    );
                }

                const invalid = variants.some(
                    (variant) =>
                        variant.yearFrom < start ||
                        (
                            end !== null &&
                            (
                                variant.yearFrom > end ||
                                variant.yearTo === null ||
                                variant.yearTo > end
                            )
                        )
                );

                if (invalid) {
                    throw new AppError(
                        409,
                        'Generation years conflict with existing variants',
                        'GENERATION_YEAR_CONFLICT'
                    );
                }
            }

            // Keep the original slug stable.
            await record.update(data, { transaction });

            return record;
        });
    }


    // ========================================
    // SOFT DEACTIVATION
    // ========================================

    async deactivate(
        resource: CatalogResource,
        id: string
    ) {
        return this.update(
            resource,
            id,
            { isActive: false }
        );
    }
}

export const motorcycleService = new MotorcycleService();
