
import {
  Model,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  CreationOptional,
} from 'sequelize';

import { sequelize } from '../../config/database';

export class MotorcycleBrand extends Model<
  InferAttributes<MotorcycleBrand>,
  InferCreationAttributes<MotorcycleBrand>
> {
  declare id: CreationOptional<string>;
  declare name: string;
  declare slug: string;
  declare countryCode: string | null;
  declare logoUrl: string | null;
  declare websiteUrl: string | null;
  declare description: string | null;
  declare isFeatured: CreationOptional<boolean>;
  declare sortOrder: CreationOptional<number>;
  declare isActive: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

MotorcycleBrand.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },

    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },

    slug: {
      type: DataTypes.STRING(120),
      allowNull: false,
      unique: true,
    },

    countryCode: DataTypes.STRING(2),
    logoUrl: DataTypes.TEXT,
    websiteUrl: DataTypes.TEXT,
    description: DataTypes.TEXT,

    isFeatured: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },

    sortOrder: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },

    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },

    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: 'motorcycle_brands',
    modelName: 'MotorcycleBrand',
  }
);
