
import type { Sequelize } from 'sequelize';

// ========================================
// AUTHENTICATION & AUTHORIZATION
// ========================================

import { Role } from './role.model';
import { User } from './user.model';
import { Permission } from './permission.model';
import { RolePermission } from './role-permission.model';
import { AuthSession } from './auth-session.model';
import { AuditLog } from './audit-log.model';

// ========================================
// MOTORCYCLE CATALOG
// ========================================

import { MotorcycleBrand } from './motorcycle-brand.model';
import { MotorcycleSegment } from './motorcycle-segment.model';
import { MotorcycleModel } from './motorcycle-model.model';
import { MotorcycleGeneration } from './motorcycle-generation.model';
import { MotorcycleVariant } from './motorcycle-variant.model';

// ========================================
// PRODUCT MANAGEMENT
// ========================================

import {
  initializeProductModels,
  associateProductModels,
} from './product.models';

// ========================================
// USERS AND ROLES
// ========================================

Role.hasMany(User, {
  foreignKey: 'roleId',
  as: 'users',
});

User.belongsTo(Role, {
  foreignKey: 'roleId',
  as: 'role',
});

// ========================================
// ROLES AND PERMISSIONS
// ========================================

Role.belongsToMany(Permission, {
  through: RolePermission,
  foreignKey: 'roleId',
  otherKey: 'permissionId',
  as: 'permissions',
});

Permission.belongsToMany(Role, {
  through: RolePermission,
  foreignKey: 'permissionId',
  otherKey: 'roleId',
  as: 'roles',
});

// ========================================
// AUTHENTICATION SESSIONS
// ========================================

User.hasMany(AuthSession, {
  foreignKey: 'userId',
  as: 'sessions',
});

AuthSession.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user',
});

// ========================================
// AUDIT LOGS
// ========================================

User.hasMany(AuditLog, {
  foreignKey: 'userId',
  as: 'auditLogs',
});

AuditLog.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user',
});

// ========================================
// MOTORCYCLE CATALOG ASSOCIATIONS
// ========================================

MotorcycleBrand.hasMany(MotorcycleModel, {
  foreignKey: 'brandId',
  as: 'models',
});

MotorcycleModel.belongsTo(MotorcycleBrand, {
  foreignKey: 'brandId',
  as: 'brand',
});

MotorcycleSegment.hasMany(MotorcycleModel, {
  foreignKey: 'segmentId',
  as: 'models',
});

MotorcycleModel.belongsTo(MotorcycleSegment, {
  foreignKey: 'segmentId',
  as: 'segment',
});

MotorcycleModel.hasMany(MotorcycleGeneration, {
  foreignKey: 'modelId',
  as: 'generations',
});

MotorcycleGeneration.belongsTo(MotorcycleModel, {
  foreignKey: 'modelId',
  as: 'motorcycleModel',
});

MotorcycleGeneration.hasMany(MotorcycleVariant, {
  foreignKey: 'generationId',
  as: 'variants',
});

MotorcycleVariant.belongsTo(MotorcycleGeneration, {
  foreignKey: 'generationId',
  as: 'generation',
});

// ========================================
// PRODUCT MANAGEMENT INITIALIZATION
// ========================================

export const initializeModels = (
  sequelize: Sequelize
): void => {
  initializeProductModels(sequelize);
  associateProductModels();
};

// ========================================
// EXPORT AUTHENTICATION MODELS
// ========================================

export {
  Role,
  User,
  Permission,
  RolePermission,
  AuthSession,
  AuditLog,
};

// ========================================
// EXPORT MOTORCYCLE MODELS
// ========================================

export {
  MotorcycleBrand,
  MotorcycleSegment,
  MotorcycleModel,
  MotorcycleGeneration,
  MotorcycleVariant,
};

// ========================================
// EXPORT PRODUCT MODELS
// ========================================

export * from './product.models';
