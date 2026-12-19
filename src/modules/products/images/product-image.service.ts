import { objectKey, objectUrl, removeObject } from './storage';
import { Op, type Transaction } from 'sequelize';
import { ProductImage } from '../../../database/models';
import type { ProductActor } from '../shared/product-audit';
import { auditChild, childOrder, requireProduct, writeChild } from '../shared/product-child';
import { ProductServiceError } from '../shared/product-service.error';
import { getPagination, buildPaginationMeta, type PaginationQuery } from '../shared/product-service.utils';
import type { CreateProductImageInput, UpdateProductImageInput } from './product-image.schema';

async function owned(productId: string, id: string, transaction: Transaction) {
  const row = await ProductImage.findOne({ where: { productId, id }, transaction, lock: transaction.LOCK.UPDATE });
  if (!row) throw new ProductServiceError(404, 'PRODUCT_IMAGE_NOT_FOUND', 'Product image not found');
  return row;
}

async function displace(productId: string, transaction: Transaction, except?: string) {
  const previous = await ProductImage.findOne({
    where: { productId, isActive: true, isPrimary: true, ...(except ? { id: { [Op.ne]: except } } : {}) },
    transaction, lock: transaction.LOCK.UPDATE,
  });
  if (previous) await previous.update({ isPrimary: false }, { transaction });
  return previous?.id ?? null;
}

export const imageService = {
  async list(productId: string, query: PaginationQuery) {
    await requireProduct(productId);
    const { rows, count } = await ProductImage.findAndCountAll({
      where: { productId }, ...getPagination(query), order: childOrder,
    });
    return { data: rows, pagination: buildPaginationMeta(count, query) };
  },

  create(productId: string, input: CreateProductImageInput, actor: ProductActor) {
    return writeChild(productId, async transaction => {
      const replacedId = input.isPrimary ? await displace(productId, transaction) : null;
      const row = await ProductImage.create({ ...input, productId }, { transaction });
      await auditChild(actor, transaction, 'PRODUCT_IMAGE', row, 'CREATED', {
        replacedId, isPrimary: row.isPrimary, isActive: row.isActive,
      });
      return row;
    });
  },

  update(productId: string, id: string, input: UpdateProductImageInput, actor: ProductActor) {
    return writeChild(productId, async transaction => {
      const row = await owned(productId, id, transaction);
      if (row.storagePath?.startsWith('lsg-managed/') && ('url' in input || 'storagePath' in input)) {
        throw new ProductServiceError(409, 'MANAGED_IMAGE', 'Upload a replacement instead');
      }
      row.set(input);
      const fields = row.changed();
      if (fields) {
        await row.save({ transaction });
        await auditChild(actor, transaction, 'PRODUCT_IMAGE', row, 'UPDATED', { fields });
      }
      return row;
    });
  },

  primary(productId: string, id: string, isPrimary: boolean, actor: ProductActor) {
    return writeChild(productId, async transaction => {
      const row = await owned(productId, id, transaction);
      if (isPrimary && !row.isActive) {
        throw new ProductServiceError(409, 'PRODUCT_IMAGE_INACTIVE', 'Activate the image before selecting it');
      }
      if (row.isPrimary === isPrimary) return row;
      const replacedId = isPrimary ? await displace(productId, transaction, id) : null;
      await row.update({ isPrimary }, { transaction });
      await auditChild(actor, transaction, 'PRODUCT_IMAGE', row, 'PRIMARY_CHANGED', { isPrimary, replacedId });
      return row;
    });
  },

  status(productId: string, id: string, isActive: boolean, actor: ProductActor) {
    return writeChild(productId, async transaction => {
      const row = await owned(productId, id, transaction);
      if (row.isActive === isActive) return row;
      const wasPrimary = row.isPrimary;
      await row.update({ isActive, isPrimary: false }, { transaction });
      await auditChild(actor, transaction, 'PRODUCT_IMAGE', row, isActive ? 'ACTIVATED' : 'DEACTIVATED', { wasPrimary });
      return row;
    });
  },

  async remove(productId: string, id: string, actor: ProductActor) {
    const object = await writeChild(productId, async transaction => {
      const row = await owned(productId, id, transaction);
      const key = row.storagePath?.startsWith('lsg-managed/') ? row.storagePath.split('/').pop()!.split('.')[0] : null;
      if (key !== null && (row.storagePath !== objectKey(productId, key) || row.url !== objectUrl(key))) {
        throw new ProductServiceError(409, 'INVALID_OWNER', 'Object ownership mismatch');
      }
      await row.destroy({ transaction });
      await auditChild(actor, transaction, 'PRODUCT_IMAGE', row, 'DELETED', { wasPrimary: row.isPrimary, object: key });
      return key;
    });
    if (object) {
      try { await removeObject(productId, object); }
      catch { return { id, productId, cleanupPending: true, object }; }
    }
    return { id, productId };
  },
};
