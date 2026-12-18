import { testHooks } from './test-target.cjs';
import { Sequelize } from 'sequelize';
import { env } from './env';

if (process.env.VITEST && env.NODE_ENV !== 'test') {
  throw new Error('Vitest must run in test mode');
}

export const sequelize = new Sequelize(
  env.NODE_ENV === 'test' ? env.DB_TEST_NAME : env.DB_NAME,

  env.DB_USER,
  env.DB_PASSWORD,

  {
    host: env.DB_HOST,
    port: env.DB_PORT,
    dialect: 'postgres',
    hooks: env.NODE_ENV !== 'test' ? {} : process.env.LSG_OFFLINE === '1'
      ? { beforeConnect() { throw new Error('Test database connection blocked'); } }
      : testHooks(process.env, 'runner'),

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

    dialectOptions: env.NODE_ENV === 'test'
      ? { statement_timeout: 10000, lock_timeout: 8000, connectionTimeoutMillis: 5000 }
      : env.DB_SSL
      ? {
          ssl: {
            require: true,
            rejectUnauthorized: true,
          },
        }
      : {},
  }
);
