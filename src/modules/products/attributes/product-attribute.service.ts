import type { Transaction } from 'sequelize';
import { ProductAttribute } from '../../../database/models';
import type { ProductActor } from '../shared/product-audit';
import { auditChild, childOrder, requireProduct, writeChild } from '../shared/product-child';
import { ProductServiceError } from '../shared/product-service.error';
import { getPagination, buildPaginationMeta, type PaginationQuery } from '../shared/product-service.utils';
import type { CreateProductAttributeInput, UpdateProductAttributeInput } from './product-attribute.schema';

async function owned(productId: string, id: string, transaction: Transaction) {
  const row = await ProductAttribute.findOne({ where: { productId, id }, transaction, lock: transaction.LOCK.UPDATE });
  if (!row) throw new ProductServiceError(404, 'PRODUCT_ATTRIBUTE_NOT_FOUND', 'Product attribute not found');
  return row;
}

export const attributeService = {
  async list(productId: string, query: PaginationQuery) {
    await requireProduct(productId);
    const { rows, count } = await ProductAttribute.findAndCountAll({
      where: { productId }, ...getPagination(query), order: childOrder,
    });
    return { data: rows, pagination: buildPaginationMeta(count, query) };
  },

  create(productId: string, input: CreateProductAttributeInput, actor: ProductActor) {
    return writeChild(productId, async transaction => {
      const row = await ProductAttribute.create({ ...input, productId }, { transaction });
      await auditChild(actor, transaction, 'PRODUCT_ATTRIBUTE', row, 'CREATED', { isPublic: row.isPublic });
      return row;
    });
  },

  update(productId: string, id: string, input: UpdateProductAttributeInput, actor: ProductActor) {
    return writeChild(productId, async transaction => {
      const row = await owned(productId, id, transaction);
      row.set(input);
      const fields = row.changed();
      if (fields) {
        await row.save({ transaction });
        await auditChild(actor, transaction, 'PRODUCT_ATTRIBUTE', row, 'UPDATED', { fields, isPublic: row.isPublic });
      }
      return row;
    });
  },

  remove(productId: string, id: string, actor: ProductActor) {
    return writeChild(productId, async transaction => {
      const row = await owned(productId, id, transaction);
      await row.destroy({ transaction });
      await auditChild(actor, transaction, 'PRODUCT_ATTRIBUTE', row, 'DELETED', { isPublic: row.isPublic });
      return { id, productId };
    });
  },
};
