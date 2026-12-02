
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
    IdentifierType,
} from '../../modules/products/shared/product.constants';

import type { Product } from './product.model';

import {
    uuidPrimaryKey,
    uuidForeignKey,
    timestampFields,
    productModelOptions,
} from './product-model.helpers';

export class ProductIdentifier extends Model<
    InferAttributes<ProductIdentifier>,
    InferCreationAttributes<ProductIdentifier>
> {
    declare id: CreationOptional<string>;

    declare productId: string;
    declare identifierType: IdentifierType;

    declare value: string;
    declare normalizedValue: string;

    declare manufacturer: string | null;
    declare isPrimary: CreationOptional<boolean>;

    declare createdAt: CreationOptional<Date>;
    declare updatedAt: CreationOptional<Date>;

    declare product?: NonAttribute<Product>;
}

export const initProductIdentifier = (
    sequelize: Sequelize
): void => {
    ProductIdentifier.init(
        {
            id: uuidPrimaryKey(),

            productId: uuidForeignKey('products'),

            identifierType: {
                type: DataTypes.STRING(30),
                allowNull: false,
            },

            value: {
                type: DataTypes.STRING(150),
                allowNull: false,
            },

            normalizedValue: {
                type: DataTypes.STRING(150),
                allowNull: false,
            },

            manufacturer: DataTypes.STRING(150),

            isPrimary: {
                type: DataTypes.BOOLEAN,
                allowNull: false,
                defaultValue: false,
            },

            ...timestampFields(),
        },
        {
            sequelize,
            modelName: 'ProductIdentifier',
            tableName: 'product_identifiers',
            ...productModelOptions,
        }
    );
};
