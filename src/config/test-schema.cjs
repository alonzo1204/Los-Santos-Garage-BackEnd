const migrations = [
  ['20261125160506-create-roles.js', 'roles'],
  ['20261125160910-create-users.js', 'users'],
  ['20261126155013-create-permissions.js', 'permissions'],
  ['20261126155025-create-role-permissions.js', 'role_permissions'],
  ['20261126155029-create-auth-sessions.js', 'auth_sessions'],
  ['20261126155034-create-audit-logs.js', 'audit_logs'],
  ['20261126200734-create-motorcycle-catalog.js', 'motorcycle_brands', 'motorcycle_segments',
    'motorcycle_models', 'motorcycle_generations', 'motorcycle_variants'],
  ['20261127121444-create-product-management.js', 'product_brands', 'categories', 'products',
    'product_identifiers', 'product_listings', 'product_images', 'product_attributes', 'product_compatibilities'],
];
const files = migrations.map(([file]) => file);
const motorcycles = ['motorcycle_brands', 'motorcycle_segments', 'motorcycle_models',
  'motorcycle_generations', 'motorcycle_variants'];
const readInsertDelete = ['roles', 'permissions', 'users', 'role_permissions', 'audit_logs', 'auth_sessions', ...motorcycles];
const editable = ['product_brands', 'products', 'categories', 'product_identifiers',
  'product_listings', 'product_images', 'product_attributes', 'product_compatibilities'];

function checkInventory(tables, history, runner, owner) {
  if (history.length > files.length || (runner && history.length !== files.length) ||
      history.some((name, i) => name !== files[i])) throw new Error('Unexpected migration history');
  const expected = new Set(migrations.slice(0, history.length).flatMap(group => group.slice(1)));
  if (history.length || tables.length) expected.add('sequelize_meta');
  for (const table of tables) {
    if (!expected.delete(table.name) || table.owner !== owner || table.kind !== 'r' || table.rls !== false) {
      throw new Error('Unexpected integration relation');
    }
    if (runner) {
      const edit = editable.includes(table.name);
      const fixture = edit || readInsertDelete.includes(table.name);
      const lockOnly = motorcycles.includes(table.name);
      if (table.can_read !== true || table.timestamp_only !== lockOnly ||
          table.can_insert !== fixture || table.can_delete !== fixture ||
          table.can_update !== edit || table.excess !== false) {
        throw new Error('Unexpected integration table privileges');
      }
    }
  }
  if (expected.size) throw new Error('Incomplete integration schema');
}

const inventorySql = `SELECT relname AS name, relkind AS kind, pg_get_userbyid(relowner) AS owner,
  relrowsecurity AS rls, has_table_privilege(oid,'SELECT') AS can_read,
  (ARRAY(SELECT attname FROM pg_attribute a WHERE a.attrelid=pg_class.oid AND a.attnum>0
    AND NOT a.attisdropped AND has_column_privilege(pg_class.oid,a.attnum,'UPDATE')) = ARRAY['updated_at']::name[]) AS timestamp_only,
  has_any_column_privilege(oid,'INSERT') AS can_insert, has_table_privilege(oid,'DELETE') AS can_delete,
  has_table_privilege(oid,'UPDATE') AS can_update,
  (has_table_privilege(oid,'TRUNCATE,TRIGGER,REFERENCES,MAINTAIN') OR
   has_table_privilege(oid,'SELECT WITH GRANT OPTION,INSERT WITH GRANT OPTION,UPDATE WITH GRANT OPTION,DELETE WITH GRANT OPTION') OR
   has_any_column_privilege(oid,'SELECT WITH GRANT OPTION,INSERT WITH GRANT OPTION,UPDATE WITH GRANT OPTION') OR
   has_any_column_privilege(oid,'INSERT') <> has_table_privilege(oid,'INSERT') OR
   (has_any_column_privilege(oid,'UPDATE') AND NOT has_table_privilege(oid,'UPDATE')
     AND relname NOT IN ('motorcycle_brands','motorcycle_segments','motorcycle_models',
       'motorcycle_generations','motorcycle_variants')) OR
   has_any_column_privilege(oid,'REFERENCES') OR EXISTS (SELECT FROM pg_trigger tr
     WHERE tr.tgrelid=pg_class.oid AND NOT tr.tgisinternal)) AS excess
  FROM pg_class WHERE relnamespace='public'::regnamespace AND relkind IN ('r','p','v','m','f')`;

const indexes = {
  products_sku_key: ['products', 'sku', ''],
  products_slug_key: ['products', 'slug', ''],
  uq_products_sku_ci: ['products', 'uppersku', ''],
  uq_product_identifier: ['product_identifiers', 'product_id,identifier_type,normalized_value', ''],
  uq_product_primary_identifier: ['product_identifiers', 'product_id,identifier_type', 'is_primary=true'],
  product_listings_product_id_key: ['product_listings', 'product_id', ''],
  uq_product_primary_image: ['product_images', 'product_id', 'is_primary=trueANDis_active=true'],
  uq_product_attribute_key: ['product_attributes', 'product_id,attribute_key', ''],
  uq_product_fitment: ['product_compatibilities', 'product_id,variant_id,year_from,COALESCEyear_to,9999', ''],
};

function checkConstraints(keys, constraints) {
  for (const [name, [table, columns, predicate]] of Object.entries(indexes)) {
    const index = keys.find(row => row.name === name && row.table_name === table);
    const normalize = value => value.replace(/::text|[()\s]/g, '');
    const definition = name === 'uq_product_fitment'
      ? index?.columns.replace(/(?:\(year_to\)|year_to)::integer/g, 'year_to') : index?.columns;
    if (!definition || normalize(definition) !== columns || normalize(index.predicate ?? '') !== predicate) {
      throw new Error('Unexpected unique index: ' + name);
    }
  }
  const required = [
    ['products','brand_id','product_brands','r'], ['products','category_id','categories','r'],
    ['product_identifiers','product_id','products','c'], ['categories','parent_id','categories','r'],
    ['product_listings','product_id','products','r'], ['product_images','product_id','products','c'],
    ['product_attributes','product_id','products','c'],
    ['product_compatibilities','product_id','products','c'],
    ['product_compatibilities','variant_id','motorcycle_variants','r'],
  ];
  if (constraints.some(row => !row.valid) || required.some(([table, column, parent, action]) =>
    !constraints.some(row => row.kind === 'f' && row.table_name === table && row.column_name === column &&
      row.parent === parent && row.parent_column === 'id' && row.action === action && row.on_update === 'c')) ||
    !['chk_identifier_type', 'chk_category_parent', 'chk_product_type', 'chk_image_sort_order',
      'chk_attribute_sort_order', 'chk_listing_currency', 'chk_listing_prices', 'chk_listing_price_on_request',
      'chk_listing_status', 'chk_listing_publish', 'chk_listing_availability', 'chk_listing_sort_order',
      'chk_compatibility_years', 'chk_fitment_type', 'chk_verification_status', 'chk_compatibility_verified'].every(name =>
      constraints.some(row => row.kind === 'c' && row.name === name))) {
    throw new Error('Unexpected integration constraints');
  }
}

async function verifySchema(client, purpose, owner) {
  const { rows: tables } = await client.query(inventorySql);
  const meta = tables.find(t => t.name === 'sequelize_meta');
  if (meta && (meta.kind !== 'r' || meta.owner !== owner)) throw new Error('Unexpected history owner');
  const history = meta ? (await client.query('SELECT name FROM public.sequelize_meta ORDER BY name'))
    .rows.map(row => row.name) : [];
  checkInventory(tables, history, purpose === 'runner', owner);
  if (history.length < files.length) return;
  const keys = await client.query(`SELECT idx.relname AS name, t.relname AS table_name,
    pg_get_expr(i.indpred,i.indrelid) AS predicate,
    array_to_string(ARRAY(SELECT pg_get_indexdef(i.indexrelid,k,true)
      FROM generate_series(1,i.indnkeyatts::int) AS k ORDER BY k), ',') AS columns
    FROM pg_index i JOIN pg_class idx ON idx.oid=i.indexrelid JOIN pg_class t ON t.oid=i.indrelid
    WHERE t.relnamespace='public'::regnamespace AND i.indisunique AND i.indisvalid AND i.indisready`);
  const constraints = await client.query(`SELECT c.conname AS name,c.contype AS kind,c.convalidated AS valid,
    t.relname AS table_name,a.attname AS column_name,p.relname AS parent,b.attname AS parent_column,
    c.confdeltype AS action,c.confupdtype AS on_update
    FROM pg_constraint c JOIN pg_class t ON t.oid=c.conrelid
    LEFT JOIN pg_class p ON p.oid=c.confrelid AND p.relnamespace=t.relnamespace
    LEFT JOIN pg_attribute a ON a.attrelid=t.oid AND ARRAY[a.attnum]=c.conkey
    LEFT JOIN pg_attribute b ON b.attrelid=p.oid AND ARRAY[b.attnum]=c.confkey
    WHERE t.relnamespace='public'::regnamespace`);
  checkConstraints(keys.rows, constraints.rows);
}

module.exports = { files, checkInventory, checkConstraints, verifySchema };
