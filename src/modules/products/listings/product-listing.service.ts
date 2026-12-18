import { Op, Transaction, type OrderItem } from 'sequelize';
import { sequelize } from '../../../config/database';
import { Category, Product, ProductBrand, ProductListing } from '../../../database/models';
import { auditService } from '../../audit/audit.service';
import type { ProductActor } from '../shared/product-audit';
import type { ListingStatus } from '../shared/product.constants';
import { ProductServiceError } from '../shared/product-service.error';
import { buildPaginationMeta, escapeLikePattern, getPagination } from '../shared/product-service.utils';
import {
  listingPriceStateSchema, publishableSchema,
  type CreateProductListingInput, type UpdateProductListingInput, type ListingAction, type ListingQuery,
} from './product-listing.schema';

const orders: Record<ListingQuery['sortBy'], OrderItem> = {
  newest: ['createdAt', 'DESC'], oldest: ['createdAt', 'ASC'], updated: ['updatedAt', 'DESC'],
  title_asc: ['title', 'ASC'], title_desc: ['title', 'DESC'], sort_order: ['sortOrder', 'ASC'],
};
const transitions: Record<ListingAction, { from: ListingStatus[]; to: ListingStatus; event: string }> = {
  PUBLISH: { from: ['DRAFT'], to: 'PUBLISHED', event: 'PUBLISHED' },
  UNPUBLISH: { from: ['PUBLISHED'], to: 'DRAFT', event: 'UNPUBLISHED' },
  ARCHIVE: { from: ['DRAFT', 'PUBLISHED'], to: 'ARCHIVED', event: 'ARCHIVED' },
  RESTORE: { from: ['ARCHIVED'], to: 'DRAFT', event: 'RESTORED' },
};
const serializable = { isolationLevel: Transaction.ISOLATION_LEVELS.SERIALIZABLE };
const missing = () => new ProductServiceError(404, 'LISTING_NOT_FOUND', 'Listing not found');

async function lockProduct(productId: string, transaction: Transaction) {
  const product = await Product.findByPk(productId, { transaction, lock: transaction.LOCK.UPDATE });
  if (!product) throw new ProductServiceError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
  return product;
}

async function lockListing(id: string, transaction: Transaction) {
  // Immutable productId lets catalog and listing writers take the product lock first.
  const ref = await ProductListing.findByPk(id, { attributes: ['productId'], transaction });
  if (!ref) throw missing();
  const product = await lockProduct(ref.productId, transaction);
  const listing = await ProductListing.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
  if (!listing || listing.productId !== product.id) throw missing();
  return { listing, product };
}

type CommercialState = Pick<ProductListing, 'regularPrice' | 'salePrice' | 'priceOnRequest'
  | 'currency' | 'title' | 'availability'>;

async function validatePublication(state: CommercialState, product: Product, transaction: Transaction) {
  publishableSchema.parse({ title: state.title, currency: state.currency, availability: state.availability });
  const prices = listingPriceStateSchema.parse(state);
  if (!prices.priceOnRequest && !prices.regularPrice) {
    throw new ProductServiceError(409, 'LISTING_PRICE_REQUIRED', 'A price or price on request is required');
  }
  if (!product.isActive) throw new ProductServiceError(409, 'PRODUCT_INACTIVE', 'Inactive product');
  const options = { transaction, lock: transaction.LOCK.SHARE };
  if (product.brandId && !(await ProductBrand.findByPk(product.brandId, options))?.isActive) {
    throw new ProductServiceError(409, 'PRODUCT_BRAND_INACTIVE', 'An active brand is required');
  }
  if (!(await Category.findByPk(product.categoryId, options))?.isActive) {
    throw new ProductServiceError(409, 'CATEGORY_INACTIVE', 'An active category is required');
  }
}

async function audit(listing: ProductListing, actor: ProductActor, transaction: Transaction,
  event: string, fields: string[], previous?: ListingStatus) {
  await auditService.log({
    ...actor, action: 'PRODUCT_LISTING_' + event, entity: 'PRODUCT_LISTING', entityId: listing.id,
    metadata: { productId: listing.productId, fields, previous, status: listing.status },
  }, transaction);
  return listing;
}

export const productListingService = {
  async findAll(query: ListingQuery) {
    const { page, limit, sortBy, search, ...filters } = query;
    const pattern = { [Op.iLike]: '%' + escapeLikePattern(search ?? '') + '%' };
    const { rows, count } = await ProductListing.findAndCountAll({
      where: {
        ...filters,
        ...(search ? { [Op.or]: [{ title: pattern }, { '$product.sku$': pattern }, { '$product.name$': pattern }] } : {}),
      },
      include: [{ model: Product, as: 'product', required: true, attributes: ['id', 'sku', 'name', 'isActive'] }],
      ...getPagination({ page, limit }), order: [orders[sortBy], ['id', 'ASC']],
    });
    return { items: rows, pagination: buildPaginationMeta(count, query) };
  },

  async findById(id: string) {
    const listing = await ProductListing.findByPk(id);
    if (!listing) throw missing();
    return listing;
  },

  async create(input: CreateProductListingInput, actor: ProductActor) {
    return sequelize.transaction(serializable, async transaction => {
      await lockProduct(input.productId, transaction);
      // The unique FK is the final arbiter for simultaneous creates.
      const listing = await ProductListing.create({ ...input, status: 'DRAFT', publishedAt: null }, { transaction });
      return audit(listing, actor, transaction, 'CREATED', Object.keys(input));
    });
  },

  async update(id: string, input: UpdateProductListingInput, actor: ProductActor) {
    return sequelize.transaction(serializable, async transaction => {
      const { listing, product } = await lockListing(id, transaction);
      if (listing.status === 'ARCHIVED') {
        throw new ProductServiceError(409, 'LISTING_ARCHIVED', 'Restore the listing before editing');
      }
      const state = { ...listing.get({ plain: true }), ...input };
      if (listing.status === 'PUBLISHED') await validatePublication(state, product, transaction);
      else listingPriceStateSchema.parse(state);
      const fields = (Object.keys(input) as (keyof UpdateProductListingInput)[])
        .filter(key => listing[key] !== input[key]);
      if (!fields.length) return listing;
      await listing.update(input, { transaction });
      const pricing = fields.some(key => ['currency', 'regularPrice', 'salePrice', 'priceOnRequest'].includes(key));
      const event = pricing ? 'PRICE_CHANGED' : fields.includes('availability') ? 'AVAILABILITY_CHANGED' : 'UPDATED';
      return audit(listing, actor, transaction, event, fields);
    });
  },

  async transition(id: string, action: ListingAction, actor: ProductActor) {
    return sequelize.transaction(serializable, async transaction => {
      const { listing, product } = await lockListing(id, transaction);
      const previous = listing.status;
      const { from, to, event } = transitions[action];
      if (previous === to) return listing;
      if (!from.includes(previous)) {
        throw new ProductServiceError(409, 'INVALID_LISTING_TRANSITION', 'Invalid listing transition');
      }
      if (to === 'PUBLISHED') await validatePublication(listing, product, transaction);
      await listing.update({ status: to, publishedAt: to === 'PUBLISHED' ? new Date() : null }, { transaction });
      return audit(listing, actor, transaction, event, ['status', 'publishedAt'], previous);
    });
  },
};
