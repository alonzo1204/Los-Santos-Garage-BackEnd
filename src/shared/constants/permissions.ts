
export const PERMISSIONS = {
  DASHBOARD_READ: 'dashboard.read',

  USERS_READ: 'users.read',
  USERS_CREATE: 'users.create',
  USERS_UPDATE: 'users.update',
  USERS_DELETE: 'users.delete',

  ROLES_READ: 'roles.read',
  ROLES_MANAGE: 'roles.manage',

  PRODUCTS_READ: 'products.read',
  PRODUCTS_CREATE: 'products.create',
  PRODUCTS_UPDATE: 'products.update',
  PRODUCTS_DELETE: 'products.delete',
  
  LISTINGS_READ: 'listings.read',
  LISTINGS_CREATE: 'listings.create',
  LISTINGS_UPDATE: 'listings.update',
  LISTINGS_PUBLISH: 'listings.publish',
  LISTINGS_ARCHIVE: 'listings.archive',
  LISTINGS_MANAGE: 'listings.manage',

  CATEGORIES_READ: 'categories.read',
  CATEGORIES_MANAGE: 'categories.manage',

  MOTORCYCLES_READ: 'motorcycles.read',
  MOTORCYCLES_MANAGE: 'motorcycles.manage',

  SERVICES_READ: 'services.read',
  SERVICES_MANAGE: 'services.manage',

  BANNERS_READ: 'banners.read',
  BANNERS_MANAGE: 'banners.manage',

  PROJECTS_READ: 'projects.read',
  PROJECTS_MANAGE: 'projects.manage',

  ANALYTICS_READ: 'analytics.read',

  SETTINGS_READ: 'settings.read',
  SETTINGS_MANAGE: 'settings.manage',

  AUDIT_READ: 'audit.read',

  // Future inventory module
  INVENTORY_READ: 'inventory.read',
  INVENTORY_MANAGE: 'inventory.manage',
  INVENTORY_MOVEMENTS: 'inventory.movements',

  WAREHOUSES_READ: 'warehouses.read',
  WAREHOUSES_MANAGE: 'warehouses.manage',

  SUPPLIERS_READ: 'suppliers.read',
  SUPPLIERS_MANAGE: 'suppliers.manage',

  PURCHASES_READ: 'purchases.read',
  PURCHASES_MANAGE: 'purchases.manage',

  COSTS_READ: 'costs.read',
  COSTS_MANAGE: 'costs.manage',

} as const;

export type PermissionCode =
  (typeof PERMISSIONS)[keyof typeof PERMISSIONS];
