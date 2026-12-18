'use strict';

const { randomUUID } = require('node:crypto');

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.transaction(async transaction => {
      for (const action of ['create', 'update', 'publish', 'archive']) {
        await queryInterface.sequelize.query(
          `INSERT INTO permissions (id, code, name, module, created_at, updated_at)
           VALUES (:id, :code, :name, 'listings', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
           ON CONFLICT (code) DO NOTHING`,
          { transaction, replacements: {
            id: randomUUID(), code: 'listings.' + action, name: 'listings - ' + action,
          } }
        );
      }
    });
  },

  async down() {
    // Existing codes and subsequent assignments cannot be attributed to this seed.
    throw new Error('Review listing permission assignments before manual removal');
  },
};
