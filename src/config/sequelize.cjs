const { target, testHooks, checkCli, assertApplicationTarget } = require('./test-target.cjs');
const integration = checkCli(process.argv.slice(2), process.env);
if (integration && require.main?.filename !== require.resolve('./db-command.cjs')) {
  throw new Error('Use the guarded integration scripts');
}
if (!integration) {
  require('dotenv').config();
  assertApplicationTarget(process.env);
}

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

module.exports = integration ? {
  test: {
    ...baseConfig,
    database: target.database,
    password: process.env.LSG_IT_PASSWORD,
    hooks: testHooks(process.env, 'migrator'),
  },
} : {
  development: { ...baseConfig },
  production: { ...baseConfig },
};
