
import type { Sequelize } from 'sequelize';

import { initProductBrand } from './product-brand.model';
import { initCategory } from './category.model';
import { initProduct } from './product.model';
import { initProductIdentifier } from './product-identifier.model';
import { initProductListing } from './product-listing.model';
import { initProductImage } from './product-image.model';
import { initProductCompatibility } from './product-compatibility.model';
import { initProductAttribute } from './product-attribute.model';

import { associateProductModels } from './product.associations';

export const initializeProductModels = (
    sequelize: Sequelize
): void => {
    initProductBrand(sequelize);
    initCategory(sequelize);
    initProduct(sequelize);
    initProductIdentifier(sequelize);
    initProductListing(sequelize);
    initProductImage(sequelize);
    initProductCompatibility(sequelize);
    initProductAttribute(sequelize);
};

export { associateProductModels };

export { ProductBrand } from './product-brand.model';
export { Category } from './category.model';
export { Product } from './product.model';
export { ProductIdentifier } from './product-identifier.model';
export { ProductListing } from './product-listing.model';
export { ProductImage } from './product-image.model';
export { ProductCompatibility } from './product-compatibility.model';
export { ProductAttribute } from './product-attribute.model';
