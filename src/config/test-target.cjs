const { verifySchema } = require('./test-schema.cjs');

const target = Object.freeze({
  database: 'lsg_integration_test', fallback: 'lsg_disabled',
  host: '127.0.0.1', port: 55432, owner: 'lsg_it_admin',
  runner: 'lsg_it_runner', migrator: 'lsg_it_migrator',
});

function integrationRequested(env) {
  return env.NODE_ENV === 'test' || env.DB_PORT === String(target.port) || !!env.VITEST || !!env.LSG_ALLOW_TEST_DB ||
    !!env.LSG_IT_PASSWORD || [target.runner, target.migrator, target.owner].includes(env.DB_USER);
}

function assertApplicationTarget(env) {
  if (env.NODE_ENV === 'production' && env.DB_NAME === 'lsg_development') {
    throw new Error('Development database forbidden in production');
  }
  if (integrationRequested(env) || ['lsg-test', 'lsg_test', target.database, target.fallback].includes(env.DB_NAME)) {
    throw new Error('Reserved target in application configuration');
  }
}

function requireTarget(env, purpose) {
  const role = purpose === 'runner' ? target.runner : target.migrator;
  if (!['runner', 'migrator'].includes(purpose) || env.NODE_ENV !== 'test' ||
      env.LSG_ALLOW_TEST_DB !== target.database || env.DB_NAME !== target.fallback ||
      env.DB_TEST_NAME !== target.database || env.DB_USER !== role ||
      env.DB_HOST !== target.host || env.DB_PORT !== String(target.port) ||
      !env.LSG_IT_PASSWORD?.trim() || env.DB_PASSWORD || env.DATABASE_URL ||
      env.DB_SSL !== 'false' || Object.keys(env).some(key => /^PG(HOST|PORT|DATABASE|USER|PASSWORD|SERVICE|OPTIONS|PASSFILE|SSL)/i.test(key) && env[key])) {
    throw new Error('Test database connection blocked');
  }
  return role;
}

function checkCli(argv, env) {
  const [command, flag, mode] = argv;
  const integration = integrationRequested(env) || mode === 'test';
  const commands = integration ? ['db:migrate', 'db:migrate:status']
    : ['db:migrate', 'db:migrate:status', 'db:migrate:undo', 'db:seed:all'];
  const exact = argv.length === 3 && flag === '--env';
  if (!commands.includes(command) || (integration ? !(exact && mode === 'test')
    : !(argv.length === 1 || (exact && ['development', 'production'].includes(mode))))) {
    throw new Error('Unsupported database command or overrides');
  }
  if (integration) requireTarget(env, 'migrator');
  return integration;
}

const identitySql = `SELECT current_database() AS db, current_schema() AS schema,
  current_user AS username, session_user AS login, host(inet_server_addr()) AS address,
  inet_server_port() AS port, pg_get_userbyid(d.datdba) AS owner,
  current_schemas(false) = ARRAY['public']::name[] AND
  (SELECT pg_get_userbyid(nspowner) = 'pg_database_owner' FROM pg_namespace WHERE nspname='public')
    AND current_setting('server_version_num')::int = 180004 AS path_ok,
  has_schema_privilege('public','USAGE') AS usage_ok,
  has_schema_privilege('public','CREATE') AS ddl,
  has_database_privilege(d.oid,'CREATE,TEMP') OR r.rolsuper OR r.rolcreatedb OR
  r.rolcreaterole OR r.rolreplication OR r.rolbypassrls OR r.rolinherit OR
  EXISTS (SELECT FROM pg_auth_members WHERE member=r.oid) AS elevated
  FROM pg_database d JOIN pg_roles r ON r.rolname=current_user WHERE d.datname=current_database()`;

function testHooks(environment, purpose = 'runner') {
  return {
    beforeConnect(config) {
      const role = requireTarget(environment, purpose);
      if (config.database !== target.database || config.username !== role ||
          config.password !== environment.LSG_IT_PASSWORD || config.host !== target.host ||
          Number(config.port) !== target.port || config.dialectOptions?.connectionString ||
          config.dialectOptions?.stream || config.dialectOptions?.options) {
        throw new Error('Unexpected test connection configuration');
      }
    },
    async afterConnect(client) {
      try {
        const role = requireTarget(environment, purpose);
        const { rows: [row] } = await client.query(identitySql);
        if (row?.db !== target.database || row.schema !== 'public' || row.path_ok !== true ||
            row.port !== target.port || row.address !== target.host || row.owner !== target.owner ||
            row.username !== role || row.login !== role || row.elevated !== false ||
            row.usage_ok !== true || row.ddl !== (purpose === 'migrator')) {
          throw new Error('Unexpected PostgreSQL identity or privileges');
        }
        await verifySchema(client, purpose, target.migrator);
      } catch (error) {
        await client.end();
        throw error;
      }
    },
  };
}

module.exports = { target, requireTarget, integrationRequested, assertApplicationTarget, checkCli, testHooks };
