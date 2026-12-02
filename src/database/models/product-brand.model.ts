
import {
  Model,
  DataTypes,
  Sequelize,
  InferAttributes,
  InferCreationAttributes,
  CreationOptional,
} from 'sequelize';

import {
  uuidPrimaryKey,
  activeField,
  timestampFields,
  productModelOptions,
} from './product-model.helpers';

export class ProductBrand extends Model<
  InferAttributes<ProductBrand>,
  InferCreationAttributes<ProductBrand>
> {
  declare id: CreationOptional<string>;

  declare name: string;
  declare slug: string;

  declare countryCode: string | null;
  declare logoUrl: string | null;
  declare websiteUrl: string | null;
  declare description: string | null;

  declare isActive: CreationOptional<boolean>;

  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export const initProductBrand = (
  sequelize: Sequelize
): void => {
  ProductBrand.init(
    {
      id: uuidPrimaryKey(),

      name: {
        type: DataTypes.STRING(150),
        allowNull: false,
      },

      slug: {
        type: DataTypes.STRING(180),
        allowNull: false,
        unique: true,
      },

      countryCode: DataTypes.STRING(2),
      logoUrl: DataTypes.TEXT,
      websiteUrl: DataTypes.TEXT,
      description: DataTypes.TEXT,

      isActive: activeField(),

      ...timestampFields(),
    },
    {
      sequelize,
      modelName: 'ProductBrand',
      tableName: 'product_brands',
      ...productModelOptions,
    }
  );
};
