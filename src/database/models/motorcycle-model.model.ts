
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

import type { MotorcycleBrand } from './motorcycle-brand.model';
import type { MotorcycleSegment } from './motorcycle-segment.model';

export class MotorcycleModel extends Model<
  InferAttributes<MotorcycleModel>,
  InferCreationAttributes<MotorcycleModel>
> {
  declare id: CreationOptional<string>;

  declare brandId: ForeignKey<MotorcycleBrand['id']>;
  declare segmentId: ForeignKey<MotorcycleSegment['id']> | null;

  declare name: string;
  declare slug: string;
  declare description: string | null;
  declare imageUrl: string | null;
  declare isActive: CreationOptional<boolean>;

  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  declare brand?: NonAttribute<MotorcycleBrand>;
  declare segment?: NonAttribute<MotorcycleSegment>;
}

MotorcycleModel.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },

    brandId: {
      type: DataTypes.UUID,
      allowNull: false,
    },

    segmentId: {
      type: DataTypes.UUID,
      allowNull: true,
    },

    name: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },

    slug: {
      type: DataTypes.STRING(180),
      allowNull: false,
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
    tableName: 'motorcycle_models',
    modelName: 'MotorcycleModel',
  }
);
