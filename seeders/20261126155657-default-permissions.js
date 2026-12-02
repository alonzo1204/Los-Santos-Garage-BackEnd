
'use strict';

const { randomUUID } = require('node:crypto');

const permissions = [
  'dashboard.read',

  'users.read',
  'users.create',
  'users.update',
  'users.delete',

  'roles.read',
  'roles.manage',

  'products.read',
  'products.create',
  'products.update',
  'products.delete',

  'listings.read',
  'listings.manage',

  'categories.read',
  'categories.manage',

  'motorcycles.read',
  'motorcycles.manage',

  'services.read',
  'services.manage',

  'banners.read',
  'banners.manage',

  'projects.read',
  'projects.manage',

  'analytics.read',

  'settings.read',
  'settings.manage',

  'audit.read',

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
];

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      for (const code of permissions) {
        const [module, action] = code.split('.');

        await queryInterface.sequelize.query(
          `
          INSERT INTO permissions (
            id, code, name, module,
            created_at, updated_at
          )
          VALUES (
            :id, :code, :name, :module,
            CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
          )
          ON CONFLICT (code) DO NOTHING
          `,
          {
            replacements: {
              id: randomUUID(),
              code,
              name: `${module} - ${action}`,
              module,
            },
            transaction,
          }
        );
      }
    });
  },

  async down() {
    throw new Error(
      'Default permissions must not be removed automatically.'
    );
  },
};
