
import { DataTypes } from 'sequelize';

export const uuidPrimaryKey = () => ({
  type: DataTypes.UUID,
  defaultValue: DataTypes.UUIDV4,
  primaryKey: true,
  allowNull: false,
});

export const uuidForeignKey = (
  table: string,
  allowNull = false
) => ({
  type: DataTypes.UUID,
  allowNull,
  references: {
    model: table,
    key: 'id',
  },
});

export const activeField = () => ({
  type: DataTypes.BOOLEAN,
  allowNull: false,
  defaultValue: true,
});

export const sortOrderField = () => ({
  type: DataTypes.INTEGER,
  allowNull: false,
  defaultValue: 0,
});

export const timestampFields = () => ({
  createdAt: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  updatedAt: {
    type: DataTypes.DATE,
    allowNull: false,
  },
});

export const productModelOptions = {
  timestamps: true,
  underscored: true,
  freezeTableName: true,
} as const;
