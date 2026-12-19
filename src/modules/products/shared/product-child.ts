import { Transaction, type Model } from 'sequelize';
import { z } from 'zod';
import { sequelize } from '../../../config/database';
import { Product } from '../../../database/models';
import { auditService } from '../../audit/audit.service';
import type { ProductActor } from './product-audit';
import { uuidSchema } from './product-common.schema';
import { ProductServiceError } from './product-service.error';

export const productParams = z.object({ productId: uuidSchema }).strict();
export const childQuery = z.object({
  page: z.string().regex(/^[1-9]\d*$/).transform(Number).pipe(z.number().max(10000)).default(1),
  limit: z.string().regex(/^[1-9]\d*$/).transform(Number).pipe(z.number().max(100)).default(20),
}).strict();
export const childOrder = [['sortOrder', 'ASC'], ['createdAt', 'ASC'], ['id', 'ASC']] as [string, string][];

export async function requireProduct(id: string, transaction?: Transaction) {
  const product = await Product.findByPk(id, {
    attributes: ['id', 'compatibilityType', 'isActive'], transaction, lock: transaction?.LOCK.UPDATE,
  });
  if (!product) throw new ProductServiceError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
  return product;
}

// A waiting writer must see the primary committed by the previous lock holder.
export function writeChild<T>(productId: string, write: (tx: Transaction, product: Product) => Promise<T>) {
  return sequelize.transaction({ isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED }, async tx => {
    const product = await requireProduct(productId, tx);
    return write(tx, product);
  });
}

export async function auditChild(
  actor: ProductActor, transaction: Transaction, entity: 'PRODUCT_IMAGE' | 'PRODUCT_ATTRIBUTE' | 'PRODUCT_COMPATIBILITY',
  row: Model & { id: string; productId: string }, action: string, metadata: Record<string, unknown>,
) {
  await auditService.log({
    ...actor, entity, entityId: row.id, action: entity + '_' + action,
    metadata: { productId: row.productId, ...metadata },
  }, transaction);
}
