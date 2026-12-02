
'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.createTable(
        'users',
        {
          id: {
            type: Sequelize.UUID,
            allowNull: false,
            primaryKey: true,
          },

          role_id: {
            type: Sequelize.UUID,
            allowNull: false,

            references: {
              model: 'roles',
              key: 'id',
            },

            onUpdate: 'CASCADE',
            onDelete: 'RESTRICT',
          },

          first_name: {
            type: Sequelize.STRING(100),
            allowNull: false,
          },

          last_name: {
            type: Sequelize.STRING(100),
            allowNull: false,
          },

          email: {
            type: Sequelize.STRING(254),
            allowNull: false,
            unique: true,
          },

          password_hash: {
            type: Sequelize.STRING(255),
            allowNull: false,
          },

          phone: {
            type: Sequelize.STRING(20),
            allowNull: true,
          },

          is_active: {
            type: Sequelize.BOOLEAN,
            allowNull: false,
            defaultValue: true,
          },

          last_login_at: {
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
        'users',
        ['role_id'],
        {
          name: 'idx_users_role_id',
          transaction,
        }
      );

      await queryInterface.sequelize.query(
        `ALTER TABLE users
         ADD CONSTRAINT chk_users_email_lowercase
         CHECK (email = LOWER(email))`,
        { transaction }
      );
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('users');
  },
};
