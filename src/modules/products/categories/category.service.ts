import { auditReference, type ProductActor } from '../shared/product-audit';
import { Product } from '../../../database/models/product.model';

import {
    Op,
    UniqueConstraintError,
    Transaction,
} from 'sequelize';

import type {
    WhereOptions,
    OrderItem,
    InferAttributes,
} from 'sequelize';

import {
    Category,
} from '../../../database/models/category.model';

import type {
    CreateCategoryInput,
    UpdateCategoryInput,
    CategoryListQuery,
} from './category.schema';

import {
    getPagination,
    buildPaginationMeta,
    generateProductSlug,
    escapeLikePattern,
} from '../shared/product-service.utils';

import {
    ProductServiceError,
} from '../shared/product-service.error';

export interface CategoryTreeNode {
    id: string;
    parentId: string | null;
    name: string;
    slug: string;
    description: string | null;
    imageUrl: string | null;
    sortOrder: number;
    isActive: boolean;
    children: CategoryTreeNode[];
}

export class CategoryService {

    // ========================================
    // FIND ALL
    // ========================================

    async findAll(query: CategoryListQuery) {
        const where: WhereOptions<
            InferAttributes<Category>
        > = {};

        if (query.isActive !== undefined) {
            where.isActive = query.isActive;
        }

        if (query.parentId === 'root') {
            where.parentId = null;
        } else if (query.parentId) {
            where.parentId = query.parentId;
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
            CategoryListQuery['sortBy'],
            OrderItem[]
        > = {
            name_asc: [['name', 'ASC']],
            name_desc: [['name', 'DESC']],
            newest: [['createdAt', 'DESC']],
            oldest: [['createdAt', 'ASC']],
        };

        const { rows, count } =
            await Category.findAndCountAll({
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
        id: string,
        transaction?: Transaction
    ): Promise<Category> {
        const category = await Category.findByPk(id, {
            transaction,
            lock: transaction?.LOCK.UPDATE,
        });

        if (!category) {
            throw new ProductServiceError(
                404,
                'CATEGORY_NOT_FOUND',
                'Category not found'
            );
        }

        return category;
    }

    // ========================================
    // GET CATEGORY TREE
    // ========================================

    async getTree(
        onlyActive = false
    ): Promise<CategoryTreeNode[]> {
        const categories = await Category.findAll({
            where: onlyActive
                ? { isActive: true }
                : {},

            order: [
                ['sortOrder', 'ASC'],
                ['name', 'ASC'],
                ['id', 'ASC'],
            ],
        });

        const map = new Map<
            string,
            CategoryTreeNode
        >();

        const roots: CategoryTreeNode[] = [];

        for (const category of categories) {
            map.set(category.id, {
                id: category.id,
                parentId: category.parentId,
                name: category.name,
                slug: category.slug,
                description: category.description,
                imageUrl: category.imageUrl,
                sortOrder: category.sortOrder,
                isActive: category.isActive,
                children: [],
            });
        }

        for (const node of map.values()) {
            if (node.parentId === null) {
                roots.push(node);
                continue;
            }

            const parent = map.get(node.parentId);

            if (parent) {
                parent.children.push(node);
            }
        }

        return roots;
    }

    // ========================================
    // CREATE
    // ========================================

    async create(
        input: CreateCategoryInput,
        actor: ProductActor
    ): Promise<Category> {
        const sequelize = this.getSequelize();

        try {
            return await sequelize.transaction(
                {
                    isolationLevel:
                        Transaction.ISOLATION_LEVELS.SERIALIZABLE,
                },
                async (transaction) => {
                    const parentId = input.parentId ?? null;
                    const isActive = input.isActive ?? true;

                    await this.validateParent(
                        null,
                        parentId,
                        isActive,
                        transaction
                    );

                    const category = await Category.create(
                        {
                            parentId,
                            name: input.name,
                            slug: generateProductSlug(input.name),

                            description: input.description ?? null,
                            imageUrl: input.imageUrl ?? null,

                            sortOrder: input.sortOrder ?? 0,
                            isActive,
                        },
                        { transaction }
                    );
                    await auditReference(actor, transaction, 'CATEGORY', category);
                    return category;
                }
            );
        } catch (error) {
            this.handleWriteError(error);
        }
    }

    // ========================================
    // UPDATE
    // ========================================

    async update(
        id: string,
        input: UpdateCategoryInput,
        actor: ProductActor
    ): Promise<Category> {
        const sequelize = this.getSequelize();

        try {
            return await sequelize.transaction(
                {
                    isolationLevel:
                        Transaction.ISOLATION_LEVELS.SERIALIZABLE,
                },
                async (transaction) => {
                    const category = await this.findById(
                        id,
                        transaction
                    );

                    const parentId =
                        input.parentId !== undefined
                            ? input.parentId
                            : category.parentId;

                    const isActive =
                        input.isActive ?? category.isActive;

                    await this.validateParent(
                        id,
                        parentId,
                        isActive,
                        transaction
                    );

                    if (!isActive) {
                        await this.validateDeactivation(
                            id,
                            transaction
                        );
                    }

                    const previous = category.isActive;
                    await category.update(input, { transaction });
                    await auditReference(actor, transaction, 'CATEGORY', category, {
                        previous,
                        fields: Object.keys(input),
                    });
                    return category;
                }
            );
        } catch (error) {
            this.handleWriteError(error);
        }
    }

    // ========================================
    // CHANGE STATUS
    // ========================================

    async changeStatus(
        id: string,
        isActive: boolean,
        actor: ProductActor
    ): Promise<Category> {
        return this.update(id, { isActive }, actor);
    }

    // ========================================
    // VALIDATE PARENT
    // ========================================

    private async validateParent(
        categoryId: string | null,
        parentId: string | null,
        isActive: boolean,
        transaction: Transaction
    ): Promise<void> {
        if (parentId === null) {
            return;
        }

        const visited = new Set<string>();

        let currentId: string | null = parentId;

        while (currentId !== null) {
            if (
                currentId === categoryId ||
                visited.has(currentId)
            ) {
                throw new ProductServiceError(
                    409,
                    'CATEGORY_CYCLE_DETECTED',
                    'Circular category hierarchy is not allowed'
                );
            }

            visited.add(currentId);

            const parent: Category | null =
                await Category.findByPk(currentId, {
                    transaction,
                });

            if (!parent) {
                throw new ProductServiceError(
                    400,
                    'INVALID_CATEGORY_PARENT',
                    'Parent category does not exist'
                );
            }

            if (isActive && !parent.isActive) {
                throw new ProductServiceError(
                    409,
                    'CATEGORY_PARENT_INACTIVE',
                    'An active category cannot have an inactive ancestor'
                );
            }

            currentId = parent.parentId;
        }
    }

    // ========================================
    // VALIDATE DEACTIVATION
    // ========================================

    private async validateDeactivation(
        id: string,
        transaction: Transaction
    ): Promise<void> {
        if (await Product.findOne({
            attributes: ['id'],
            where: { categoryId: id, isActive: true },
            transaction,
        })) {
            throw new ProductServiceError(409, 'CATEGORY_HAS_ACTIVE_PRODUCTS',
                'Deactivate or move active products first');
        }

        const activeChildren = await Category.count({
            where: {
                parentId: id,
                isActive: true,
            },
            transaction,
        });

        if (activeChildren > 0) {
            throw new ProductServiceError(
                409,
                'CATEGORY_HAS_ACTIVE_CHILDREN',
                'Deactivate child categories before deactivating their parent'
            );
        }
    }

    // ========================================
    // SEQUELIZE INSTANCE
    // ========================================

    private getSequelize() {
        const sequelize = Category.sequelize;

        if (!sequelize) {
            throw new Error(
                'Category model has not been initialized'
            );
        }

        return sequelize;
    }

    // ========================================
    // ERROR HANDLER
    // ========================================

    private handleWriteError(
        error: unknown
    ): never {
        if (error instanceof UniqueConstraintError) {
            throw new ProductServiceError(
                409,
                'CATEGORY_ALREADY_EXISTS',
                'A category with this unique value already exists'
            );
        }

        if (
            error instanceof Error &&
            'parent' in error
        ) {
            const parent = error.parent as {
                code?: string;
            } | undefined;

            if (parent?.code === '40001') {
                throw new ProductServiceError(
                    409,
                    'CATEGORY_CONCURRENT_UPDATE',
                    'Concurrent category modification. Please retry.'
                );
            }
        }

        throw error;
    }
}

export const categoryService =
    new CategoryService();
