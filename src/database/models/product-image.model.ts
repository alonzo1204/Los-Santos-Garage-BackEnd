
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
    activeField,
    sortOrderField,
    timestampFields,
    productModelOptions,
} from './product-model.helpers';

export class ProductImage extends Model<
    InferAttributes<ProductImage>,
    InferCreationAttributes<ProductImage>
> {
    declare id: CreationOptional<string>;

    declare productId: string;

    declare url: string;
    declare storagePath: string | null;
    declare altText: string | null;

    declare isPrimary: CreationOptional<boolean>;
    declare sortOrder: CreationOptional<number>;
    declare isActive: CreationOptional<boolean>;

    declare createdAt: CreationOptional<Date>;
    declare updatedAt: CreationOptional<Date>;

    declare product?: NonAttribute<Product>;
}

export const initProductImage = (
    sequelize: Sequelize
): void => {
    ProductImage.init(
        {
            id: uuidPrimaryKey(),

            productId: uuidForeignKey('products'),

            url: {
                type: DataTypes.TEXT,
                allowNull: false,
            },

            storagePath: DataTypes.TEXT,
            altText: DataTypes.STRING(250),

            isPrimary: {
                type: DataTypes.BOOLEAN,
                allowNull: false,
                defaultValue: false,
            },

            sortOrder: sortOrderField(),
            isActive: activeField(),

            ...timestampFields(),
        },
        {
            sequelize,
            modelName: 'ProductImage',
            tableName: 'product_images',
            ...productModelOptions,
        }
    );
};
