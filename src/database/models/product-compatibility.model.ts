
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
    FitmentType,
    VerificationStatus,
} from '../../modules/products/shared/product.constants';

import type { Product } from './product.model';
import type { MotorcycleVariant } from './motorcycle-variant.model';

import {
    uuidPrimaryKey,
    uuidForeignKey,
    activeField,
    timestampFields,
    productModelOptions,
} from './product-model.helpers';

export class ProductCompatibility extends Model<
    InferAttributes<ProductCompatibility>,
    InferCreationAttributes<ProductCompatibility>
> {
    declare id: CreationOptional<string>;

    declare productId: string;
    declare variantId: string;

    declare yearFrom: number;
    declare yearTo: number | null;

    declare fitmentType: CreationOptional<FitmentType>;

    declare verificationStatus:
        CreationOptional<VerificationStatus>;

    declare sourceReference: string | null;
    declare notes: string | null;

    declare verifiedAt: Date | null;

    declare isActive: CreationOptional<boolean>;

    declare createdAt: CreationOptional<Date>;
    declare updatedAt: CreationOptional<Date>;

    declare product?: NonAttribute<Product>;
    declare variant?: NonAttribute<MotorcycleVariant>;
}

export const initProductCompatibility = (
    sequelize: Sequelize
): void => {
    ProductCompatibility.init(
        {
            id: uuidPrimaryKey(),

            productId: uuidForeignKey('products'),

            variantId: uuidForeignKey(
                'motorcycle_variants'
            ),

            yearFrom: {
                type: DataTypes.SMALLINT,
                allowNull: false,
            },

            yearTo: DataTypes.SMALLINT,

            fitmentType: {
                type: DataTypes.STRING(30),
                allowNull: false,
                defaultValue: 'DIRECT',
            },

            verificationStatus: {
                type: DataTypes.STRING(30),
                allowNull: false,
                defaultValue: 'PENDING',
            },

            sourceReference: DataTypes.TEXT,
            notes: DataTypes.TEXT,

            verifiedAt: DataTypes.DATE,

            isActive: activeField(),

            ...timestampFields(),
        },
        {
            sequelize,
            modelName: 'ProductCompatibility',
            tableName: 'product_compatibilities',
            ...productModelOptions,
        }
    );
};
