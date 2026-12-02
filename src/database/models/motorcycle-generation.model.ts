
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

import type { MotorcycleModel } from './motorcycle-model.model';

export class MotorcycleGeneration extends Model<
  InferAttributes<MotorcycleGeneration>,
  InferCreationAttributes<MotorcycleGeneration>
> {
  declare id: CreationOptional<string>;
  declare modelId: ForeignKey<MotorcycleModel['id']>;

  declare name: string;
  declare slug: string;
  declare manufacturerCode: string | null;
  declare yearFrom: number;
  declare yearTo: number | null;
  declare description: string | null;
  declare imageUrl: string | null;
  declare isActive: CreationOptional<boolean>;

  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  declare motorcycleModel?: NonAttribute<MotorcycleModel>;
}

MotorcycleGeneration.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },

    modelId: {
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

    yearFrom: {
      type: DataTypes.SMALLINT,
      allowNull: false,
    },

    yearTo: DataTypes.SMALLINT,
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
    tableName: 'motorcycle_generations',
    modelName: 'MotorcycleGeneration',
  }
);

