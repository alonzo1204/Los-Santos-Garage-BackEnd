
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
    ProductCurrency,
    ListingStatus,
    ProductAvailability,
} from '../../modules/products/shared/product.constants';

import type { Product } from './product.model';

import {
    uuidPrimaryKey,
    uuidForeignKey,
    sortOrderField,
    timestampFields,
    productModelOptions,
} from './product-model.helpers';

export class ProductListing extends Model<
    InferAttributes<ProductListing>,
    InferCreationAttributes<ProductListing>
> {
    declare id: CreationOptional<string>;

    declare productId: string;

    declare title: string;
    declare shortDescription: string | null;
    declare description: string | null;

    declare currency: CreationOptional<ProductCurrency>;

    declare regularPrice: string | null;
    declare salePrice: string | null;

    declare priceOnRequest: CreationOptional<boolean>;

    declare availability:
        CreationOptional<ProductAvailability>;

    declare status: CreationOptional<ListingStatus>;

    declare isFeatured: CreationOptional<boolean>;
    declare sortOrder: CreationOptional<number>;

    declare seoTitle: string | null;
    declare seoDescription: string | null;

    declare publishedAt: Date | null;

    declare createdAt: CreationOptional<Date>;
    declare updatedAt: CreationOptional<Date>;

    declare product?: NonAttribute<Product>;
}

export const initProductListing = (
    sequelize: Sequelize
): void => {
    ProductListing.init(
        {
            id: uuidPrimaryKey(),

            productId: {
                ...uuidForeignKey('products'),
                unique: true,
            },

            title: {
                type: DataTypes.STRING(250),
                allowNull: false,
            },

            shortDescription: DataTypes.TEXT,
            description: DataTypes.TEXT,

            currency: {
                type: DataTypes.STRING(3),
                allowNull: false,
                defaultValue: 'PEN',
            },

            regularPrice: DataTypes.DECIMAL(12, 2),
            salePrice: DataTypes.DECIMAL(12, 2),

            priceOnRequest: {
                type: DataTypes.BOOLEAN,
                allowNull: false,
                defaultValue: false,
            },

            availability: {
                type: DataTypes.STRING(30),
                allowNull: false,
                defaultValue: 'ON_REQUEST',
            },

            status: {
                type: DataTypes.STRING(30),
                allowNull: false,
                defaultValue: 'DRAFT',
            },

            isFeatured: {
                type: DataTypes.BOOLEAN,
                allowNull: false,
                defaultValue: false,
            },

            sortOrder: sortOrderField(),

            seoTitle: DataTypes.STRING(200),
            seoDescription: DataTypes.STRING(320),

            publishedAt: DataTypes.DATE,

            ...timestampFields(),
        },
        {
            sequelize,
            modelName: 'ProductListing',
            tableName: 'product_listings',
            ...productModelOptions,
        }
    );
};
