
'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.createTable(
        'audit_logs',
        {
          id: {
            type: Sequelize.UUID,
            primaryKey: true,
            allowNull: false,
          },

          user_id: {
            type: Sequelize.UUID,
            allowNull: true,
            references: {
              model: 'users',
              key: 'id',
            },
            onDelete: 'SET NULL',
          },

          action: {
            type: Sequelize.STRING(100),
            allowNull: false,
          },

          entity: {
            type: Sequelize.STRING(100),
            allowNull: true,
          },

          entity_id: {
            type: Sequelize.STRING(100),
            allowNull: true,
          },

          metadata: {
            type: Sequelize.JSONB,
            allowNull: true,
          },

          ip_address: {
            type: Sequelize.STRING(45),
            allowNull: true,
          },

          user_agent: {
            type: Sequelize.TEXT,
            allowNull: true,
          },

          created_at: {
            type: Sequelize.DATE,
            allowNull: false,
            defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
          },
        },
        { transaction }
      );

      await queryInterface.addIndex(
        'audit_logs',
        ['user_id', 'created_at'],
        { transaction }
      );

      await queryInterface.addIndex(
        'audit_logs',
        ['action', 'created_at'],
        { transaction }
      );
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('audit_logs');
  },
};
