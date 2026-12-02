
'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.createTable(
        'auth_sessions',
        {
          id: {
            type: Sequelize.UUID,
            primaryKey: true,
            allowNull: false,
          },

          user_id: {
            type: Sequelize.UUID,
            allowNull: false,
            references: {
              model: 'users',
              key: 'id',
            },
            onDelete: 'CASCADE',
          },

          token_hash: {
            type: Sequelize.STRING(64),
            allowNull: false,
            unique: true,
          },

          ip_address: {
            type: Sequelize.STRING(45),
            allowNull: true,
          },

          user_agent: {
            type: Sequelize.TEXT,
            allowNull: true,
          },

          expires_at: {
            type: Sequelize.DATE,
            allowNull: false,
          },

          revoked_at: {
            type: Sequelize.DATE,
            allowNull: true,
          },

          last_used_at: {
            type: Sequelize.DATE,
            allowNull: true,
          },

          created_at: {
            type: Sequelize.DATE,
            allowNull: false,
            defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
          },

          updated_at: {
            type: Sequelize.DATE,
            allowNull: false,
            defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
          },
        },
        { transaction }
      );

      await queryInterface.addIndex(
        'auth_sessions',
        ['user_id', 'revoked_at'],
        { transaction }
      );

      await queryInterface.addIndex(
        'auth_sessions',
        ['expires_at'],
        { transaction }
      );
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('auth_sessions');
  },
};
