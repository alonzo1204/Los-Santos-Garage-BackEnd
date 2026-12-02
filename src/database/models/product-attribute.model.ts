
import {
    Model,
    DataTypes,
    Sequelize,
    InferAttributes,
    InferCreationAttributes,
    CreationOptional,
    NonAttribute,
} from 'sequelize';

import type { Product } from './product.model';

import {
    uuidPrimaryKey,
    uuidForeignKey,
    sortOrderField,
    timestampFields,
    productModelOptions,
} from './product-model.helpers';

export type JsonValue =
    | string
    | number
    | boolean
    | null
    | JsonValue[]
    | { [key: string]: JsonValue };

export class ProductAttribute extends Model<
    InferAttributes<ProductAttribute>,
    InferCreationAttributes<ProductAttribute>
> {
    declare id: CreationOptional<string>;

    declare productId: string;

    declare attributeKey: string;
    declare label: string;

    declare value: Exclude<JsonValue, null>;

    declare unit: string | null;

    declare sortOrder: CreationOptional<number>;
    declare isPublic: CreationOptional<boolean>;

    declare createdAt: CreationOptional<Date>;
    declare updatedAt: CreationOptional<Date>;

    declare product?: NonAttribute<Product>;
}

export const initProductAttribute = (
    sequelize: Sequelize
): void => {
    ProductAttribute.init(
        {
            id: uuidPrimaryKey(),

            productId: uuidForeignKey('products'),

            attributeKey: {
                type: DataTypes.STRING(100),
                allowNull: false,
            },

            label: {
                type: DataTypes.STRING(150),
                allowNull: false,
            },

            value: {
                type: DataTypes.JSONB,
                allowNull: false,
            },

            unit: DataTypes.STRING(30),

            sortOrder: sortOrderField(),

            isPublic: {
                type: DataTypes.BOOLEAN,
                allowNull: false,
                defaultValue: true,
            },

            ...timestampFields(),
        },
        {
            sequelize,
            modelName: 'ProductAttribute',
            tableName: 'product_attributes',
            ...productModelOptions,
        }
    );
};
