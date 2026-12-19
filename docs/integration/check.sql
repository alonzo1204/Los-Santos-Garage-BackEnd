DO $check$
DECLARE
  runner constant oid := 'lsg_it_runner'::regrole;
  final_acl constant boolean := current_setting('lsg.final_acl')::boolean;
  editable constant text[] := ARRAY['products','product_brands','categories','product_identifiers'];
  added constant text[] := ARRAY['product_listings','product_images','product_attributes','product_compatibilities'];
  bikes constant text[] := ARRAY['motorcycle_brands','motorcycle_segments','motorcycle_models','motorcycle_generations','motorcycle_variants'];
  auth_tables constant text[] := ARRAY['roles','role_permissions','users','auth_sessions','audit_logs','permissions'];
  names constant text[] := editable || added || bikes || auth_tables || ARRAY['sequelize_meta'];
  t record;
  a record;
  id_only boolean;
  writable boolean;
  fixture boolean;
  has_rows boolean;
BEGIN
  IF current_database() <> 'lsg_integration_test' OR current_user <> 'lsg_it_admin' OR current_user <> session_user
    OR inet_server_addr() IS DISTINCT FROM inet '127.0.0.1' OR inet_server_port() IS DISTINCT FROM 55432
    OR current_setting('server_version_num') <> '180004' OR current_setting('listen_addresses') <> '127.0.0.1'
    OR current_setting('password_encryption') <> 'scram-sha-256' OR current_setting('server_encoding') <> 'UTF8'
    OR EXISTS (SELECT FROM pg_hba_file_rules WHERE error IS NOT NULL)
    OR NOT EXISTS (SELECT FROM pg_database WHERE datname=current_database() AND datdba=current_user::regrole)
    OR EXISTS (SELECT FROM pg_database WHERE datname='lsg_disabled')
    OR NOT EXISTS (SELECT FROM pg_roles WHERE rolname='lsg_it_migrator' AND NOT rolcanlogin)
    OR NOT EXISTS (SELECT FROM pg_roles WHERE oid=runner AND rolcanlogin
      AND NOT (rolsuper OR rolcreatedb OR rolcreaterole OR rolinherit OR rolreplication OR rolbypassrls))
    OR EXISTS (SELECT FROM pg_auth_members WHERE member=runner)
    OR has_database_privilege(runner,current_database(),'CREATE,TEMP,CONNECT WITH GRANT OPTION')
    OR NOT has_database_privilege(runner,current_database(),'CONNECT')
    OR has_schema_privilege(runner,'public','CREATE,USAGE WITH GRANT OPTION')
    OR NOT has_schema_privilege(runner,'public','USAGE')
    OR NOT EXISTS (SELECT FROM pg_namespace WHERE nspname='public' AND nspowner='pg_database_owner'::regrole)
  THEN RAISE EXCEPTION 'Unexpected integration target or role'; END IF;

  IF ARRAY(SELECT relname::text FROM pg_class WHERE relnamespace='public'::regnamespace
       AND relkind IN ('r','p','v','m','f') ORDER BY relname::text)
       <> ARRAY(SELECT unnest(names) ORDER BY 1)
    OR ARRAY(SELECT name::text FROM public.sequelize_meta ORDER BY name) <> ARRAY[
      '20261125160506-create-roles.js',
      '20261125160910-create-users.js',
      '20261126155013-create-permissions.js',
      '20261126155025-create-role-permissions.js',
      '20261126155029-create-auth-sessions.js',
      '20261126155034-create-audit-logs.js',
      '20261126200734-create-motorcycle-catalog.js',
      '20261127121444-create-product-management.js']
    OR EXISTS (SELECT FROM pg_constraint WHERE connamespace='public'::regnamespace AND NOT convalidated)
    OR EXISTS (SELECT FROM pg_index WHERE indrelid IN (SELECT oid FROM pg_class WHERE relnamespace='public'::regnamespace)
       AND (NOT indisvalid OR NOT indisready))
  THEN RAISE EXCEPTION 'Unexpected schema or history'; END IF;

  FOR t IN SELECT oid,relname::text AS n,relowner,relkind,relrowsecurity FROM pg_class
    WHERE relnamespace='public'::regnamespace AND relname::text=ANY(names)
  LOOP
    id_only := NOT final_acl AND t.n=ANY(added || bikes);
    writable := t.n=ANY(editable) OR (final_acl AND t.n=ANY(added));
    fixture := NOT id_only AND t.n <> 'sequelize_meta';
    IF t.relkind <> 'r' OR t.relowner <> 'lsg_it_migrator'::regrole OR t.relrowsecurity
      OR EXISTS (SELECT FROM pg_trigger WHERE tgrelid=t.oid AND NOT tgisinternal)
      OR has_table_privilege(runner,t.oid,'SELECT') = id_only
      OR has_table_privilege(runner,t.oid,'UPDATE') <> writable
      OR has_table_privilege(runner,t.oid,'INSERT') <> fixture
      OR has_table_privilege(runner,t.oid,'DELETE') <> fixture
      OR has_table_privilege(runner,t.oid,'TRUNCATE,REFERENCES,TRIGGER,MAINTAIN,DELETE WITH GRANT OPTION')
      OR has_any_column_privilege(runner,t.oid,'REFERENCES,SELECT WITH GRANT OPTION,INSERT WITH GRANT OPTION,UPDATE WITH GRANT OPTION')
      OR (id_only AND NOT has_column_privilege(runner,t.oid,'id','SELECT'))
      OR (final_acl AND t.n=ANY(bikes) AND NOT has_column_privilege(runner,t.oid,'updated_at','UPDATE'))
    THEN RAISE EXCEPTION 'Unexpected table ACL or owner on %',t.n; END IF;
    FOR a IN SELECT attnum,attname FROM pg_attribute WHERE attrelid=t.oid AND attnum>0 AND NOT attisdropped LOOP
      IF has_column_privilege(runner,t.oid,a.attnum,'SELECT') <> (NOT id_only OR a.attname='id')
        OR has_column_privilege(runner,t.oid,a.attnum,'INSERT') <> fixture
        OR has_column_privilege(runner,t.oid,a.attnum,'UPDATE') <>
          (writable OR (final_acl AND t.n=ANY(bikes) AND a.attname='updated_at'))
      THEN RAISE EXCEPTION 'Unexpected column privileges on %', t.n; END IF;
    END LOOP;
    IF t.n <> 'sequelize_meta' THEN
      EXECUTE format('SELECT EXISTS (SELECT FROM public.%I)',t.n) INTO has_rows;
      IF has_rows THEN RAISE EXCEPTION 'Nonempty integration relation %', t.n; END IF;
    END IF;
  END LOOP;
END;
$check$;
