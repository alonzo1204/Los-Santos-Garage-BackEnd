import { Sequelize } from 'sequelize';
import { env } from './env';

export const sequelize = new Sequelize(
  env.NODE_ENV === 'test' ? env.DB_TEST_NAME : env.DB_NAME,

  env.DB_USER,
  env.DB_PASSWORD,

  {
    host: env.DB_HOST,
    port: env.DB_PORT,
    dialect: 'postgres',

    logging: false,

    timezone: '+00:00',

    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },

    define: {
      timestamps: true,
      underscored: true,
      freezeTableName: true,
    },

    dialectOptions: env.DB_SSL
      ? {
          ssl: {
            require: true,
            rejectUnauthorized: true,
          },
        }
      : {},
  }
);
