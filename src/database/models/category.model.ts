
import {
    Model,
    DataTypes,
    Sequelize,
    InferAttributes,
    InferCreationAttributes,
    CreationOptional,
    NonAttribute,
} from 'sequelize';

import {
    uuidPrimaryKey,
    uuidForeignKey,
    activeField,
    sortOrderField,
    timestampFields,
    productModelOptions,
} from './product-model.helpers';

export class Category extends Model<
    InferAttributes<Category>,
    InferCreationAttributes<Category>
> {
    declare id: CreationOptional<string>;

    declare parentId: string | null;

    declare name: string;
    declare slug: string;

    declare description: string | null;
    declare imageUrl: string | null;

    declare sortOrder: CreationOptional<number>;
    declare isActive: CreationOptional<boolean>;

    declare createdAt: CreationOptional<Date>;
    declare updatedAt: CreationOptional<Date>;

    // Associations
    declare parent?: NonAttribute<Category | null>;
    declare children?: NonAttribute<Category[]>;
}

export const initCategory = (
    sequelize: Sequelize
): void => {
    Category.init(
        {
            id: uuidPrimaryKey(),

            parentId: uuidForeignKey('categories', true),

            name: {
                type: DataTypes.STRING(150),
                allowNull: false,
            },

            slug: {
                type: DataTypes.STRING(180),
                allowNull: false,
                unique: true,
            },

            description: DataTypes.TEXT,
            imageUrl: DataTypes.TEXT,

            sortOrder: sortOrderField(),
            isActive: activeField(),

            ...timestampFields(),
        },
        {
            sequelize,
            modelName: 'Category',
            tableName: 'categories',
            ...productModelOptions,
        }
    );
};
