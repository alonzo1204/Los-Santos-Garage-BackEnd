const testDatabase = 'lsg-test';
const hosts = new Set(['localhost', '127.0.0.1', '::1']);

function testHooks(environment) {
  return {
    beforeConnect(config) {
      if (environment.NODE_ENV !== 'test' ||
          environment.LSG_ALLOW_TEST_DB !== testDatabase ||
          !environment.DB_NAME || environment.DB_NAME === testDatabase ||
          config.database !== testDatabase ||
          !hosts.has(config.host) || Number(config.port) !== 5432) {
        throw new Error('Test database connection blocked');
      }
    },
    async afterConnect(client) {
      try {
        const { rows } = await client.query(
          'SELECT current_database() AS db, current_schema() AS schema, ' +
          'host(inet_server_addr()) AS address, inet_server_port() AS port'
        );
        const target = rows[0];
        if (target?.db !== testDatabase || target.schema !== 'public' || target.port !== 5432 ||
            !['::1', '127.0.0.1'].includes(target.address)) {
          throw new Error('Unexpected PostgreSQL test destination');
        }
      } catch (error) {
        await client.end();
        throw error;
      }
    },
  };
}

module.exports = { testDatabase, testHooks };
