import { Op, type Transaction } from 'sequelize';
import {
  MotorcycleBrand, MotorcycleGeneration, MotorcycleModel, MotorcycleSegment, MotorcycleVariant,
  ProductCompatibility, type Product,
} from '../../../database/models';
import type { ProductActor } from '../shared/product-audit';
import { auditChild, requireProduct, writeChild } from '../shared/product-child';
import { ProductServiceError } from '../shared/product-service.error';
import { buildPaginationMeta, getPagination } from '../shared/product-service.utils';
import {
  compatibilityYearStateSchema, type CompatibilityQuery, type CreateProductCompatibilityInput,
  type UpdateProductCompatibilityInput, type VerifyProductCompatibilityInput,
} from './product-compatibility.schema';

const entity = 'PRODUCT_COMPATIBILITY';
const conflict = (code: string, message: string) => new ProductServiceError(409, code, message);
const summary = ['id', 'name', 'slug', 'isActive'];

async function owned(productId: string, id: string, transaction: Transaction) {
  const row = await ProductCompatibility.findOne({
    where: { productId, id }, transaction, lock: transaction.LOCK.UPDATE,
  });
  if (!row) throw new ProductServiceError(404, 'COMPATIBILITY_NOT_FOUND', 'Compatibility not found');
  return row;
}

// Match motorcycle writers: lock the child before its parents, then brand before segment.
async function validateFitment(product: Product, row: ProductCompatibility, transaction: Transaction) {
  if (product.compatibilityType === 'UNIVERSAL') {
    throw conflict('UNIVERSAL_PRODUCT', 'Universal products do not require variant fitments');
  }
  const options = { transaction, lock: transaction.LOCK.SHARE };
  const variant = await MotorcycleVariant.findByPk(row.variantId, options);
  if (!variant) throw new ProductServiceError(404, 'VARIANT_NOT_FOUND', 'Motorcycle variant not found');
  const generation = await MotorcycleGeneration.findByPk(variant.generationId, options);
  if (!generation) throw conflict('GENERATION_NOT_FOUND', 'Missing motorcycle generation');
  const model = await MotorcycleModel.findByPk(generation.modelId, options);
  if (!model) throw conflict('MODEL_NOT_FOUND', 'Missing motorcycle model');
  const brand = await MotorcycleBrand.findByPk(model.brandId, options);
  const segment = model.segmentId ? await MotorcycleSegment.findByPk(model.segmentId, options) : null;
  if (!variant.isActive || !generation.isActive || !model.isActive || !brand?.isActive ||
      (model.segmentId && !segment?.isActive)) {
    throw conflict('INACTIVE_MOTORCYCLE', 'Inactive motorcycle hierarchy');
  }

  const { yearFrom, yearTo } = compatibilityYearStateSchema.parse(row);
  const end = Math.min(variant.yearTo ?? 2100, generation.yearTo ?? 2100);
  if (yearFrom < Math.max(variant.yearFrom, generation.yearFrom) || yearFrom > end ||
      (yearTo !== null && yearTo > end)) {
    throw new ProductServiceError(400, 'INVALID_FITMENT_YEARS', 'Years outside the motorcycle range');
  }

  if (row.verificationStatus !== 'VERIFIED') return;
  if (!row.isActive || !product.isActive || product.compatibilityType !== 'SPECIFIC') {
    throw conflict('FITMENT_NOT_VERIFIABLE', 'Verification requires active fitment and active specific product');
  }
  // Exact duplicates are also prevented by uq_product_fitment, including open intervals.
  const contradictory = await ProductCompatibility.findOne({
    attributes: ['id'], transaction,
    where: {
      productId: row.productId, variantId: row.variantId, id: { [Op.ne]: row.id },
      verificationStatus: 'VERIFIED', isActive: true, fitmentType: { [Op.ne]: row.fitmentType },
      yearFrom: { [Op.lte]: yearTo ?? end },
      [Op.or]: [{ yearTo: null }, { yearTo: { [Op.gte]: yearFrom } }],
    },
  });
  if (contradictory) throw conflict('FITMENT_CONFLICT', 'Conflicting verified fitment in this interval');
}

async function save(row: ProductCompatibility, actor: ProductActor, transaction: Transaction,
  action: string, previous: string) {
  const fields = row.changed();
  if (!fields) return row;
  await row.save({ transaction });
  await auditChild(actor, transaction, entity, row, action, {
    fields, variantId: row.variantId, previous, verificationStatus: row.verificationStatus,
  });
  return row;
}

export const compatibilityService = {
  async list(productId: string, query: CompatibilityQuery) {
    await requireProduct(productId);
    const { page, limit, ...filters } = query;
    const { rows, count } = await ProductCompatibility.findAndCountAll({
      where: { productId, ...filters }, ...getPagination({ page, limit }),
      order: [['variantId', 'ASC'], ['yearFrom', 'ASC'], ['id', 'ASC']],
      include: [{
        model: MotorcycleVariant, as: 'variant',
        attributes: [...summary, 'market', 'yearFrom', 'yearTo', 'displacementCc'],
        include: [{
          model: MotorcycleGeneration, as: 'generation', attributes: [...summary, 'yearFrom', 'yearTo'],
          include: [{
            model: MotorcycleModel, as: 'motorcycleModel', attributes: summary,
            include: [
              { model: MotorcycleBrand, as: 'brand', attributes: summary },
              { model: MotorcycleSegment, as: 'segment', attributes: summary, required: false },
            ],
          }],
        }],
      }],
    });
    return { data: rows, pagination: buildPaginationMeta(count, query) };
  },

  create(productId: string, input: CreateProductCompatibilityInput, actor: ProductActor) {
    return writeChild(productId, async (transaction, product) => {
      const row = ProductCompatibility.build({
        ...input, productId, yearTo: input.yearTo ?? null, verificationStatus: 'PENDING', verifiedAt: null,
      });
      await validateFitment(product, row, transaction);
      await row.save({ transaction });
      await auditChild(actor, transaction, entity, row, 'CREATED', {
        variantId: row.variantId, isActive: row.isActive, verificationStatus: row.verificationStatus,
      });
      return row;
    });
  },

  update(productId: string, id: string, input: UpdateProductCompatibilityInput, actor: ProductActor) {
    return writeChild(productId, async (transaction, product) => {
      const row = await owned(productId, id, transaction);
      const previous = row.verificationStatus;
      row.set(input);
      if (row.changed('yearFrom') || row.changed('yearTo') || row.changed('fitmentType') || row.changed('sourceReference')) {
        row.set({ verificationStatus: 'PENDING', verifiedAt: null });
        await validateFitment(product, row, transaction);
      }
      return save(row, actor, transaction, 'UPDATED', previous);
    });
  },

  status(productId: string, id: string, isActive: boolean, actor: ProductActor) {
    return writeChild(productId, async (transaction, product) => {
      const row = await owned(productId, id, transaction);
      if (row.isActive === isActive) return row;
      row.isActive = isActive;
      if (isActive) await validateFitment(product, row, transaction);
      return save(row, actor, transaction, isActive ? 'ACTIVATED' : 'DEACTIVATED', row.verificationStatus);
    });
  },

  verify(productId: string, id: string, input: VerifyProductCompatibilityInput, actor: ProductActor) {
    return writeChild(productId, async (transaction, product) => {
      const row = await owned(productId, id, transaction);
      const previous = row.verificationStatus;
      row.set(input);
      if (!row.changed()) return row;
      if (row.verificationStatus === 'VERIFIED') await validateFitment(product, row, transaction);
      row.verifiedAt = row.verificationStatus === 'VERIFIED' ? new Date() : null;
      return save(row, actor, transaction, 'VERIFICATION_CHANGED', previous);
    });
  },

  remove(productId: string, id: string, actor: ProductActor) {
    return writeChild(productId, async transaction => {
      const row = await owned(productId, id, transaction);
      await row.destroy({ transaction });
      await auditChild(actor, transaction, entity, row, 'DELETED', {
        variantId: row.variantId, verificationStatus: row.verificationStatus,
      });
      return { productId, id };
    });
  },
};
