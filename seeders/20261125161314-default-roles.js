
'use strict';

const { randomUUID } = require('node:crypto');

const roles = [
  {
    name: 'Super Administrator',
    code: 'SUPER_ADMIN',
    description: 'Full system access',
  },
  {
    name: 'Administrator',
    code: 'ADMIN',
    description: 'General administration',
  },
  {
    name: 'Sales',
    code: 'SALES',
    description: 'Commercial management',
  },
  {
    name: 'Inventory',
    code: 'INVENTORY',
    description: 'Inventory management',
  },
];

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      for (const role of roles) {
        await queryInterface.sequelize.query(
          `
          INSERT INTO roles (
            id,
            name,
            code,
            description,
            is_active,
            created_at,
            updated_at
          )
          VALUES (
            :id,
            :name,
            :code,
            :description,
            true,
            CURRENT_TIMESTAMP,
            CURRENT_TIMESTAMP
          )
          ON CONFLICT (code) DO NOTHING
          `,
          {
            replacements: {
              id: randomUUID(),
              ...role,
            },
            transaction,
          }
        );
      }
    });
  },

  async down() {
    throw new Error(
      'Default roles must not be removed automatically.'
    );
  },
};
