
import { ProductBrand } from './product-brand.model';
import { Category } from './category.model';
import { Product } from './product.model';
import { ProductIdentifier } from './product-identifier.model';
import { ProductListing } from './product-listing.model';
import { ProductImage } from './product-image.model';
import { ProductCompatibility } from './product-compatibility.model';
import { ProductAttribute } from './product-attribute.model';

import { MotorcycleVariant } from './motorcycle-variant.model';

export const associateProductModels = (): void => {

    // =====================================
    // CATEGORY HIERARCHY
    // =====================================

    Category.belongsTo(Category, {
        as: 'parent',
        foreignKey: 'parentId',
        onDelete: 'RESTRICT',
    });

    Category.hasMany(Category, {
        as: 'children',
        foreignKey: 'parentId',
        onDelete: 'RESTRICT',
    });

    // =====================================
    // PRODUCT BRAND
    // =====================================

    ProductBrand.hasMany(Product, {
        as: 'products',
        foreignKey: 'brandId',
        onDelete: 'RESTRICT',
    });

    Product.belongsTo(ProductBrand, {
        as: 'brand',
        foreignKey: 'brandId',
        onDelete: 'RESTRICT',
    });

    // =====================================
    // PRODUCT CATEGORY
    // =====================================

    Category.hasMany(Product, {
        as: 'products',
        foreignKey: 'categoryId',
        onDelete: 'RESTRICT',
    });

    Product.belongsTo(Category, {
        as: 'category',
        foreignKey: 'categoryId',
        onDelete: 'RESTRICT',
    });

    // =====================================
    // PRODUCT IDENTIFIERS
    // =====================================

    Product.hasMany(ProductIdentifier, {
        as: 'identifiers',
        foreignKey: 'productId',
        onDelete: 'CASCADE',
    });

    ProductIdentifier.belongsTo(Product, {
        as: 'product',
        foreignKey: 'productId',
        onDelete: 'CASCADE',
    });

    // =====================================
    // PRODUCT LISTING
    // =====================================

    Product.hasOne(ProductListing, {
        as: 'listing',
        foreignKey: 'productId',
        onDelete: 'RESTRICT',
    });

    ProductListing.belongsTo(Product, {
        as: 'product',
        foreignKey: 'productId',
        onDelete: 'RESTRICT',
    });

    // =====================================
    // PRODUCT IMAGES
    // =====================================

    Product.hasMany(ProductImage, {
        as: 'images',
        foreignKey: 'productId',
        onDelete: 'CASCADE',
    });

    ProductImage.belongsTo(Product, {
        as: 'product',
        foreignKey: 'productId',
        onDelete: 'CASCADE',
    });

    // =====================================
    // PRODUCT COMPATIBILITIES
    // =====================================

    Product.hasMany(ProductCompatibility, {
        as: 'compatibilities',
        foreignKey: 'productId',
        onDelete: 'CASCADE',
    });

    ProductCompatibility.belongsTo(Product, {
        as: 'product',
        foreignKey: 'productId',
        onDelete: 'CASCADE',
    });

    MotorcycleVariant.hasMany(ProductCompatibility, {
        as: 'productCompatibilities',
        foreignKey: 'variantId',
        onDelete: 'RESTRICT',
    });

    ProductCompatibility.belongsTo(MotorcycleVariant, {
        as: 'variant',
        foreignKey: 'variantId',
        onDelete: 'RESTRICT',
    });

    // =====================================
    // PRODUCT ATTRIBUTES
    // =====================================

    Product.hasMany(ProductAttribute, {
        as: 'attributes',
        foreignKey: 'productId',
        onDelete: 'CASCADE',
    });

    ProductAttribute.belongsTo(Product, {
        as: 'product',
        foreignKey: 'productId',
        onDelete: 'CASCADE',
    });
};
