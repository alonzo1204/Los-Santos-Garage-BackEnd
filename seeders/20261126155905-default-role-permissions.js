
'use strict';

const rolePermissions = {
  SALES: [
    'dashboard.read',
    'products.read',
    'listings.read',
    'listings.manage',
    'categories.read',
    'motorcycles.read',
    'services.read',
    'banners.read',
    'banners.manage',
    'projects.read',
    'analytics.read',
  ],

  INVENTORY: [
    'dashboard.read',
    'products.read',
    'listings.read',
    'categories.read',
    'motorcycles.read',
    'inventory.read',
    'inventory.manage',
    'inventory.movements',
    'warehouses.read',
    'warehouses.manage',
    'suppliers.read',
    'suppliers.manage',
    'purchases.read',
    'purchases.manage',
    'costs.read',
    'costs.manage',
  ],
};

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      const [roles] = await queryInterface.sequelize.query(
        'SELECT id, code FROM roles',
        { transaction }
      );

      const [permissions] = await queryInterface.sequelize.query(
        'SELECT id, code FROM permissions',
        { transaction }
      );

      for (const role of roles) {
        let allowedPermissions = [];

        if (role.code === 'SUPER_ADMIN') {
          allowedPermissions = permissions;
        } else if (role.code === 'ADMIN') {
          allowedPermissions = permissions.filter(
            (permission) =>
              !permission.code.startsWith('users.') &&
              !permission.code.startsWith('roles.')
          );
        } else {
          const codes = rolePermissions[role.code] || [];

          allowedPermissions = permissions.filter(
            (permission) => codes.includes(permission.code)
          );
        }

        for (const permission of allowedPermissions) {
          await queryInterface.sequelize.query(
            `
            INSERT INTO role_permissions (
              role_id,
              permission_id,
              created_at,
              updated_at
            )
            VALUES (
              :roleId,
              :permissionId,
              CURRENT_TIMESTAMP,
              CURRENT_TIMESTAMP
            )
            ON CONFLICT (role_id, permission_id)
            DO NOTHING
            `,
            {
              replacements: {
                roleId: role.id,
                permissionId: permission.id,
              },
              transaction,
            }
          );
        }
      }
    });
  },

  async down() {
    throw new Error(
      'Role permissions must not be removed automatically.'
    );
  },
};
