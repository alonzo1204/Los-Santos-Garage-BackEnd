
import {
  Model,
  DataTypes,
  Sequelize,
  InferAttributes,
  InferCreationAttributes,
  CreationOptional,
  NonAttribute,
} from 'sequelize';

import type {
  ProductType,
  CompatibilityType,
  ProductCondition,
  UnitOfMeasure,
} from '../../modules/products/shared/product.constants';

import type { ProductBrand } from './product-brand.model';
import type { Category } from './category.model';
import type { ProductIdentifier } from './product-identifier.model';
import type { ProductListing } from './product-listing.model';
import type { ProductImage } from './product-image.model';
import type { ProductCompatibility } from './product-compatibility.model';
import type { ProductAttribute } from './product-attribute.model';

import {
  uuidPrimaryKey,
  uuidForeignKey,
  activeField,
  timestampFields,
  productModelOptions,
} from './product-model.helpers';

export class Product extends Model<
  InferAttributes<Product>,
  InferCreationAttributes<Product>
> {
  declare id: CreationOptional<string>;

  declare brandId: string | null;
  declare categoryId: string;

  declare sku: string;
  declare name: string;
  declare slug: string;

  declare productType: CreationOptional<ProductType>;

  declare compatibilityType:
    CreationOptional<CompatibilityType>;

  declare condition:
    CreationOptional<ProductCondition>;

  declare unitOfMeasure:
    CreationOptional<UnitOfMeasure>;

  declare description: string | null;
  declare internalNotes: string | null;

  declare weightGrams: string | null;
  declare lengthMm: string | null;
  declare widthMm: string | null;
  declare heightMm: string | null;

  declare isActive: CreationOptional<boolean>;

  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  // Associations
  declare brand?: NonAttribute<ProductBrand | null>;
  declare category?: NonAttribute<Category>;

  declare identifiers?: NonAttribute<ProductIdentifier[]>;
  declare listing?: NonAttribute<ProductListing | null>;
  declare images?: NonAttribute<ProductImage[]>;
  declare compatibilities?: NonAttribute<ProductCompatibility[]>;
  declare attributes?: NonAttribute<ProductAttribute[]>;
}

export const initProduct = (
  sequelize: Sequelize
): void => {
  Product.init(
    {
      id: uuidPrimaryKey(),

      brandId: uuidForeignKey(
        'product_brands',
        true
      ),

      categoryId: uuidForeignKey('categories'),

      sku: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true,
      },

      name: {
        type: DataTypes.STRING(200),
        allowNull: false,
      },

      slug: {
        type: DataTypes.STRING(250),
        allowNull: false,
        unique: true,
      },

      productType: {
        type: DataTypes.STRING(30),
        allowNull: false,
        defaultValue: 'PART',
      },

      compatibilityType: {
        type: DataTypes.STRING(30),
        allowNull: false,
        defaultValue: 'UNVERIFIED',
      },

      condition: {
        type: DataTypes.STRING(30),
        allowNull: false,
        defaultValue: 'NEW',
      },

      unitOfMeasure: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'UNIT',
      },

      description: DataTypes.TEXT,
      internalNotes: DataTypes.TEXT,

      weightGrams: DataTypes.DECIMAL(12, 3),
      lengthMm: DataTypes.DECIMAL(12, 3),
      widthMm: DataTypes.DECIMAL(12, 3),
      heightMm: DataTypes.DECIMAL(12, 3),

      isActive: activeField(),

      ...timestampFields(),
    },
    {
      sequelize,
      modelName: 'Product',
      tableName: 'products',
      ...productModelOptions,
    }
  );
};
