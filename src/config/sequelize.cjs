const { testDatabase, testHooks } = require('./test-target.cjs');
require('dotenv').config();

const baseConfig = {
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 5432),
  dialect: 'postgres',
  logging: false,

  migrationStorage: 'sequelize',
  migrationStorageTableName: 'sequelize_meta',

  seederStorage: 'sequelize',
  seederStorageTableName: 'sequelize_data',

  dialectOptions:
    process.env.DB_SSL === 'true'
      ? {
          ssl: {
            require: true,
            rejectUnauthorized: true,
          },
        }
      : {},
};

module.exports = {
  development: {
    ...baseConfig,
  },

  test: {
    ...baseConfig,
    database: process.env.DB_TEST_NAME ?? testDatabase,
    hooks: testHooks(process.env),
  },

  production: {
    ...baseConfig,
  },
};
