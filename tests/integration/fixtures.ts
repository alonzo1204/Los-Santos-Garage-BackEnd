import { randomUUID } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { QueryTypes, Transaction, type Model } from 'sequelize';
import { sequelize } from '../../src/config/database';
import { files } from '../../src/config/test-schema.cjs';

const mutations = [
  'audit_logs', 'product_compatibilities', 'product_images', 'product_attributes', 'product_listings',
  'product_identifiers', 'products', 'categories', 'product_brands',
  'motorcycle_variants', 'motorcycle_generations', 'motorcycle_models', 'motorcycle_segments', 'motorcycle_brands',
  'auth_sessions', 'users', 'role_permissions', 'roles', 'permissions',
];
const directory = resolve('.lsg-runs');
const active = resolve(directory, 'active.jsonl');
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
export const runId = randomUUID();
const confirmed = new Map<string, Map<string, number>>();
let observer: Transaction | undefined;
let started = false;
let observerPid: number;

function journal(event: string, table: string, key: string, created?: number) {
  appendFileSync(active, JSON.stringify({ runId, event, table, key, created }) + '\n', { flush: true });
}

function identify(record: Model) {
  const table = (record.constructor as typeof Model).getTableName();
  if (typeof table !== 'string' || !mutations.includes(table)) throw new Error('Unknown fixture model');
  const ids = table === 'role_permissions'
    ? [record.get('roleId'), record.get('permissionId')] : [record.get('id')];
  if (!ids.every(value => typeof value === 'string' && uuid.test(value))) throw new Error('Invalid fixture key');
  return { table, key: ids.join(':') };
}

export function reader() {
  if (!observer) throw new Error('Missing observer transaction');
  return observer;
}

export async function session(transaction: Transaction) {
  const [row] = await sequelize.query<{ pid: number; xid: string }>(
    'SELECT pg_backend_pid() AS pid, pg_current_xact_id()::text AS xid',
    { type: QueryTypes.SELECT, transaction }
  );
  if (!row.pid || !row.xid) throw new Error('Missing session identity');
  return row;
}

export async function independent(transaction: Transaction) {
  const row = await session(transaction);
  if (row.pid === observerPid) throw new Error('Observer used as writer');
  return row;
}

// The only dynamic SQL identifiers come from the checked-in model registry.
async function inventory(cleaning: boolean) {
  const transaction = reader();
  const rows = new Map<string, string[]>();
  for (const model of Object.values(sequelize.models)) {
    const name = model.tableName;
    if (!/^[a-z_]+$/.test(name)) throw new Error('Invalid relation');
    const owned = mutations.includes(name);
    const key = name === 'role_permissions' ? "role_id::text || ':' || permission_id::text" : 'id::text';
    const found = await sequelize.query<{ key: string; created: Date }>(
      'SELECT ' + key + ' AS key' + (owned ? ', created_at AS created' : '') + ' FROM public."' + name + '"' +
      (cleaning && owned ? '' : ' LIMIT 1'), { type: QueryTypes.SELECT, transaction }
    );
    if (found.some(row => !cleaning || !owned || confirmed.get(name)?.get(row.key) !== row.created.getTime())) {
      throw new Error('Unowned rows or interrupted run in ' + name + '. Manual investigation required.');
    }
    rows.set(name, found.map(row => row.key));
  }
  return rows;
}

export async function beginRun() {
  if (JSON.stringify(readdirSync('migrations').sort()) !== JSON.stringify(files) ||
      Object.keys(sequelize.models).length !== 19) throw new Error('Unexpected migration or model set');
  observer = await sequelize.transaction({ isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED });
  const [lock] = await sequelize.query<{ acquired: boolean; pid: number }>(
    'SELECT pg_try_advisory_xact_lock(55432, 4324) AS acquired, pg_backend_pid() AS pid',
    { transaction: observer, type: QueryTypes.SELECT }
  );
  if (!lock.acquired) throw new Error('Another integration run is active');
  observerPid = lock.pid;
  if (existsSync(active)) throw new Error('Unresolved fixture manifest');
  await inventory(false);
  mkdirSync(directory, { recursive: true });
  writeFileSync(active, JSON.stringify({ runId, started: new Date().toISOString() }) + '\n',
    { flag: 'wx', mode: 0o600, flush: true });
  sequelize.addHook('beforeCreate', 'fixturePlan', record => {
    const { table, key } = identify(record);
    journal('planned', table, key);
  });
  sequelize.addHook('afterCreate', 'fixtureCreated', (record, options) => {
    const { table, key } = identify(record);
    const created = record.get('createdAt');
    if (!(created instanceof Date)) throw new Error('Missing fixture timestamp');
    const mark = () => {
      // Sequelize also invokes afterCommit for an uncertain commit. Inventory verifies persistence.
      journal('candidate', table, key, created.getTime());
      if (!confirmed.has(table)) confirmed.set(table, new Map());
      confirmed.get(table)!.set(key, created.getTime());
    };
    if (options.transaction) options.transaction.afterCommit(mark);
    else mark();
  });
  started = true;
}

export async function endRun() {
  if (!observer) return;
  if (!started) return observer.rollback();
  sequelize.removeHook('beforeCreate', 'fixturePlan');
  sequelize.removeHook('afterCreate', 'fixtureCreated');
  const transaction = observer;
  try {
    if ((await session(transaction)).pid !== observerPid) throw new Error('Lost observer');
    await sequelize.query("SET LOCAL lock_timeout = '5s'", { transaction });
    await sequelize.query('LOCK TABLE ' + mutations.map(t => 'public."' + t + '"').join(', ') +
      ' IN SHARE ROW EXCLUSIVE MODE', { transaction });
    // Lock the product and motorcycle parents before checking cascading dependents.
    await sequelize.query('SELECT id FROM public.products FOR UPDATE', { transaction });
    await sequelize.query('SELECT id FROM public.motorcycle_variants FOR SHARE', { transaction });
    const rows = await inventory(true);
    for (const table of mutations) {
      const ids = rows.get(table)!;
      if (!ids.length) continue;
      const expression = table === 'role_permissions' ? "role_id::text || ':' || permission_id::text" : 'id::text';
      const [, count] = await sequelize.query(
        'DELETE FROM public."' + table + '" WHERE ' + expression + ' = ANY($1::text[]) RETURNING 1',
        { bind: [ids], transaction }
      );
      if (Number((count as { rowCount: number }).rowCount) !== ids.length) {
        throw new Error('Unexpected cleanup row count');
      }
    }
    await inventory(false);
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
  await transaction.commit();
  journal('clean', 'run', runId);
  renameSync(active, resolve(directory, runId + '.jsonl'));
}
