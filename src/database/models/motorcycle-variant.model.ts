
import {
  Model,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  CreationOptional,
  ForeignKey,
  NonAttribute,
} from 'sequelize';

import { sequelize } from '../../config/database';

import type {
  MotorcycleGeneration,
} from './motorcycle-generation.model';

export class MotorcycleVariant extends Model<
  InferAttributes<MotorcycleVariant>,
  InferCreationAttributes<MotorcycleVariant>
> {
  declare id: CreationOptional<string>;

  declare generationId: ForeignKey<MotorcycleGeneration['id']>;

  declare name: string;
  declare slug: string;
  declare manufacturerCode: string | null;
  declare engineCode: string | null;

  declare displacementCc: number | null;
  declare cylinderCount: number | null;

  declare fuelType: CreationOptional<string>;
  declare transmissionType: string | null;
  declare hasAbs: boolean | null;
  declare market: CreationOptional<string>;

  declare yearFrom: number;
  declare yearTo: number | null;

  declare specifications: CreationOptional<
    Record<string, unknown>
  >;

  declare description: string | null;
  declare imageUrl: string | null;
  declare isActive: CreationOptional<boolean>;

  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  declare generation?: NonAttribute<MotorcycleGeneration>;
}

MotorcycleVariant.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },

    generationId: {
      type: DataTypes.UUID,
      allowNull: false,
    },

    name: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },

    slug: {
      type: DataTypes.STRING(180),
      allowNull: false,
    },

    manufacturerCode: DataTypes.STRING(100),
    engineCode: DataTypes.STRING(100),
    displacementCc: DataTypes.INTEGER,
    cylinderCount: DataTypes.SMALLINT,

    fuelType: {
      type: DataTypes.STRING(30),
      allowNull: false,
      defaultValue: 'GASOLINE',
    },

    transmissionType: DataTypes.STRING(30),
    hasAbs: DataTypes.BOOLEAN,

    market: {
      type: DataTypes.STRING(30),
      allowNull: false,
      defaultValue: 'UNSPECIFIED',
    },

    yearFrom: {
      type: DataTypes.SMALLINT,
      allowNull: false,
    },

    yearTo: DataTypes.SMALLINT,

    specifications: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: {},
    },

    description: DataTypes.TEXT,
    imageUrl: DataTypes.TEXT,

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
    tableName: 'motorcycle_variants',
    modelName: 'MotorcycleVariant',
  }
);

