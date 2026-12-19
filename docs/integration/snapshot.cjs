'use strict';

const { createHash } = require('node:crypto');
const { Client } = require('pg');
const { requireTarget, target, testHooks } = require('../../src/config/test-target.cjs');

// Never pass admin credentials here. Print only the structural digest.
async function snapshot() {
  const username = requireTarget(process.env, 'runner');
  const hooks = testHooks(process.env);
  const config = { database: target.database, host: target.host, port: target.port,
    username, password: process.env.LSG_IT_PASSWORD };
  hooks.beforeConnect(config);
  const client = new Client({ ...config, user: username, ssl: false, connectionTimeoutMillis: 5000,
    statement_timeout: 10000 });
  await client.connect();
  try {
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    await hooks.afterConnect(client);
    const hash = createHash('sha256');
    const read = async text => {
      const { rows } = await client.query(text);
      hash.update(JSON.stringify(rows));
      return rows;
    };
    const roles = await read("SELECT rolname,rolcanlogin FROM pg_roles WHERE rolname='lsg_it_migrator'");
    if (roles.length !== 1 || roles[0].rolcanlogin) throw Error();
    const tables = await read(`SELECT oid,relname,relkind,relowner,relacl::text FROM pg_class
      WHERE relnamespace='public'::regnamespace AND relkind='r' ORDER BY relname`);
    if (tables.length !== 20) throw Error();
    for (const { relname } of tables) {
      if (relname === 'sequelize_meta') continue;
      if (!/^[a-z_]+$/.test(relname)) throw Error();
      if ((await client.query('SELECT 1 FROM public."' + relname + '" LIMIT 1')).rowCount) throw Error();
    }
    await read('SELECT name FROM public.sequelize_meta ORDER BY name');
    await read(`SELECT a.attrelid,a.attnum,a.attname,a.atttypid,a.atttypmod,a.attnotnull,a.attacl::text,
      pg_get_expr(d.adbin,d.adrelid) AS default_expr FROM pg_attribute a
      JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=c.oid AND d.adnum=a.attnum
      WHERE c.relnamespace='public'::regnamespace AND a.attnum>0 ORDER BY 1,2`);
    await read("SELECT conname,pg_get_constraintdef(oid) FROM pg_constraint WHERE connamespace='public'::regnamespace ORDER BY oid");
    await read("SELECT indexname,indexdef FROM pg_indexes WHERE schemaname='public' ORDER BY indexname");
    await read("SELECT nspacl::text FROM pg_namespace WHERE nspname='public'");
    await read("SELECT datacl::text FROM pg_database WHERE datname=current_database()");
    await client.query('ROLLBACK');
    process.stdout.write(hash.digest('hex') + '\n');
  } finally {
    await client.end();
  }
}

snapshot().catch(() => {
  console.error('Integration snapshot rejected. Stop and review identity, schema, ACL and residues.');
  process.exitCode = 1;
});
