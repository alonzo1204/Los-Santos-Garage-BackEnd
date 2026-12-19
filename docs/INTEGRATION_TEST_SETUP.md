# Integración aislada en Windows · PostgreSQL 18

**Modelo local aprobado por el propietario para la autorización 2.** Solo infraestructura. Migraciones y pruebas persistentes requieren autorizaciones separadas. Detenerse ante cualquier error o discrepancia. No reinicializar directorios con residuos.

## 1. Arquitectura y requisitos

| Entorno | Destino | Política |
|---|---|---|
| Desarrollo | lsg_development, puerto 5432 | Mantener intacto |
| Base preexistente | lsg-test | Prohibido conectarse, migrar o probar allí. Contiene tablas ajenas |
| Integración | 127.0.0.1:55432, lsg_integration_test, esquema public | Instancia independiente. Único destino de esta guía |
| Reserva | lsg_disabled | Debe permanecer inexistente |

Usar Windows PowerShell 5.1 sin elevar, PostgreSQL 18 y Node 24 con dependencias verificadas. Se acepta la cuenta local actual del operador de confianza con checkout independiente LSG-Integration-Tests, código revisado, proceso limpio, datos con ACL privada y tres contraseñas nuevas distintas. No se exige cuenta adicional ni firewall global. La misma cuenta puede leer archivos de desarrollo, alterar los datos del clúster y alcanzar otros servidores o 5432 fuera del flujo validado. La separación de carpetas, HBA y validadores no aíslan el sistema operativo ni bloquean tráfico saliente. Nunca ejecutar código ajeno ni acceder a desarrollo durante la integración.

[La política](../src/config/test-target.cjs) valida destino, contraseña exclusiva de proceso, identidad de sesión y usuario, propietarios, versión, ruta de búsqueda y privilegios. [El inventario](../src/config/test-schema.cjs) exige que el migrador vea una base vacía o un prefijo exacto y coherente de las ocho migraciones. El ejecutor requiere todas, 19 tablas de negocio vacías, sequelize_meta, permisos acotados, índices críticos y restricciones. No se admite sequelize_data ni se necesitan seeders.

No llamar directamente a sequelize-cli, npx ni binarios alternativos. Los [scripts del repositorio](../package.json) pasan por [un validador previo](../src/config/db-command.cjs) que rechaza argumentos extra, URLs, archivos alternativos, rutas y entornos no autorizados. Una herramienta externa que omita la configuración del repositorio queda fuera de ese control. No compartir las credenciales del administrador con Node.

## 2. Aprobación de infraestructura · una sola vez

Abrir Windows PowerShell local sin perfil ni transcripción. El propietario ejecuta el primer bloque en consola interactiva, después los bloques de psql por separado. El directorio vacío se preparó previamente con herencia desactivada para operador, SYSTEM y administradores. Si falta o no coincide, parar. No enviar contraseñas, capturas ni historiales. Usar una contraseña nueva para initdb y repetirla al acceder como administrador. No copiar esta clave a Node.

```powershell
$ErrorActionPreference = 'Stop'
$bin = 'C:\Program Files\PostgreSQL\18\bin'
$data = Join-Path $env:LOCALAPPDATA 'LSG-Integration-PG18'
$root = Join-Path $env:LOCALAPPDATA 'LSG-Integration-Tests'
Set-Location -LiteralPath $root
$id = [Security.Principal.WindowsIdentity]::GetCurrent()
if ($env:USERDOMAIN -ne $env:COMPUTERNAME -or ([Security.Principal.WindowsPrincipal]$id).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { throw 'Unexpected user' }
if (Get-ChildItem Env: | Where-Object Name -Match '^(PG|DB_|LSG_|DATABASE_URL|NODE_OPTIONS|NODE_PATH|JWT|AWS_|.*PASSWORD|.*SECRET|.*TOKEN)') { throw 'Use a clean session' }
if (Test-Path "$env:APPDATA\postgresql\pgpass.conf") { throw 'Unexpected password file' }
if (Get-ChildItem -Force -File -Recurse | Where-Object { $_.Name -match '^\.env($|\.)' -and $_.Name -ne '.env.example' }) { throw 'Private environment' }
if ((Get-Item -Force $root).Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Unexpected checkout link' }
$head = git rev-parse HEAD
if ($LASTEXITCODE -or $head -ne '8dad4c83e81cd36fa4390132c6df80c418c52077') { throw 'Review checkout revision' }
$changes = git status --porcelain --untracked-files=all
if ($LASTEXITCODE -or ($changes | Where-Object { $_ -notmatch '^ M (AGENTS\.md|docs/INTEGRATION_TEST_SETUP\.md)$' })) { throw 'Unexpected changes' }
$dir = Get-Item -LiteralPath $data -Force
if (!$dir.PSIsContainer -or ($dir.Attributes -band [IO.FileAttributes]::ReparsePoint) -or (Get-ChildItem -LiteralPath $data -Force)) { throw 'Expected empty private directory' }
$acl = Get-Acl -LiteralPath $data
$sid = [Security.Principal.SecurityIdentifier]
$allowed = @($id.User.Value,'S-1-5-18','S-1-5-32-544')
if (!$acl.AreAccessRulesProtected -or $acl.GetOwner($sid) -ne $id.User -or $acl.Access.Count -ne 3) { throw 'Unexpected ACL' }
foreach ($rule in $acl.Access) {
  $who = $rule.IdentityReference.Translate($sid).Value
  if ($who -notin $allowed -or $rule.AccessControlType -ne 'Allow' -or $rule.FileSystemRights -ne 'FullControl' -or [int]$rule.InheritanceFlags -ne 3 -or [int]$rule.PropagationFlags -ne 0) { throw 'Unexpected access' }
  $allowed = @($allowed | Where-Object { $_ -ne $who })
}
if ([Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners() | Where-Object Port -eq 55432) { throw 'Port in use' }
& "$bin\initdb.exe" -D $data -U lsg_it_admin -W -A scram-sha-256 -E UTF8 --locale=Spanish_Peru.1252
if ($LASTEXITCODE -ne 0) { throw 'initdb failed' }
@'
host postgres,lsg_integration_test lsg_it_admin 127.0.0.1/32 scram-sha-256
host lsg_integration_test lsg_it_migrator,lsg_it_runner 127.0.0.1/32 scram-sha-256
host all all 0.0.0.0/0 reject
host all all ::/0 reject
'@ | Set-Content -LiteralPath (Join-Path $data 'pg_hba.conf') -Encoding ascii
@'
port = 55432
listen_addresses = '127.0.0.1'
password_encryption = 'scram-sha-256'
'@ | Add-Content -LiteralPath (Join-Path $data 'postgresql.conf') -Encoding ascii
& "$bin\pg_ctl.exe" -D $data -l (Join-Path $data 'startup.log') -w start
if ($LASTEXITCODE -ne 0) { throw 'Startup failed' }
$admin = @('-X','-v','ON_ERROR_STOP=1','-h','127.0.0.1','-p','55432','-U','lsg_it_admin','-W')
& "$bin\psql.exe" @admin -d postgres
```

En psql verificar primero el directorio, el administrador, la dirección y el puerto. Interrumpir si no corresponden al clúster recién creado. No usar el administrador para Sequelize. `\password` solicita cada secreto de forma interactiva. PostgreSQL exige ejecutar CREATE DATABASE fuera de un bloque transaccional.

```sql
SELECT current_database(), current_user, inet_server_addr(), inet_server_port(), current_setting('data_directory');
SHOW server_version;
SHOW listen_addresses;
SHOW password_encryption;
SELECT datname, pg_encoding_to_char(encoding), datlocprovider, datcollate, datctype FROM pg_database ORDER BY 1;
SELECT rule_number,type,database,user_name,address,netmask,auth_method FROM pg_hba_file_rules ORDER BY rule_number;
SELECT line_number, error FROM pg_hba_file_rules WHERE error IS NOT NULL;
```

Exigir postgres, lsg_it_admin, directorio recién inicializado, 127.0.0.1 como única escucha, 55432, versión 18, SCRAM, UTF8, proveedor c y Spanish_Peru.1252. Solo postgres y plantillas, exactamente las cuatro reglas anteriores en orden y cero errores HBA. Ante discrepancia salir con `\q`. Solo si todo coincide, ejecutar línea a línea en esa sesión. Esperar a que termine cada `\password` antes de pegar más líneas. Usar claves diferentes y detenerse ante cualquier error.

```sql
CREATE ROLE lsg_it_migrator LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS;
CREATE ROLE lsg_it_runner LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS;
\password lsg_it_migrator
\password lsg_it_runner
CREATE DATABASE lsg_integration_test OWNER lsg_it_admin TEMPLATE template0;
REVOKE ALL ON DATABASE lsg_integration_test FROM PUBLIC;
GRANT CONNECT ON DATABASE lsg_integration_test TO lsg_it_migrator, lsg_it_runner;
\connect lsg_integration_test
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE, CREATE ON SCHEMA public TO lsg_it_migrator;
GRANT USAGE ON SCHEMA public TO lsg_it_runner;
ALTER ROLE lsg_it_migrator IN DATABASE lsg_integration_test SET search_path = public;
ALTER ROLE lsg_it_runner IN DATABASE lsg_integration_test SET search_path = public;
SELECT current_database(), current_schema(), current_user, inet_server_addr(), inet_server_port();
SELECT pg_encoding_to_char(encoding), datlocprovider, datcollate, datctype
FROM pg_database WHERE datname = current_database();
SELECT count(*) FROM pg_class WHERE relnamespace='public'::regnamespace AND relkind IN ('r','p');
SELECT datname, pg_get_userbyid(datdba) AS owner FROM pg_database ORDER BY 1;
SELECT rolname, rolcanlogin, rolsuper, rolcreatedb, rolcreaterole, rolinherit, rolreplication, rolbypassrls,
  EXISTS (SELECT FROM pg_auth_members WHERE member=r.oid) AS memberships,
  has_database_privilege(r.oid,current_database(),'CONNECT') AS connect_ok,
  has_database_privilege(r.oid,current_database(),'CREATE,TEMP') AS db_extra,
  has_schema_privilege(r.oid,'public','USAGE') AS usage_ok,
  has_schema_privilege(r.oid,'public','CREATE') AS schema_create
FROM pg_roles r WHERE rolname !~ '^pg_' ORDER BY 1;
SELECT count(*) AS unexpected_tables FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname !~ '^pg_' AND n.nspname <> 'information_schema' AND c.relkind IN ('r','p','f');
SELECT count(*) AS scram_logins FROM pg_authid WHERE rolname IN ('lsg_it_admin','lsg_it_migrator','lsg_it_runner')
AND rolpassword LIKE 'SCRAM-SHA-256$%';
\q
```

Esperar cero tablas, UTF8, proveedor c y ambos valores regionales `Spanish_Peru.1252`, como en desarrollo. Detenerse si el sistema no admite esa configuración. Ver [initdb](https://www.postgresql.org/docs/18/app-initdb.html) y [psql](https://www.postgresql.org/docs/18/app-psql.html).


Exigir base de integración propiedad de lsg_it_admin, sin lsg_disabled, cero tablas, tres logins SCRAM y solo administrador como superusuario. Migrador y runner sin atributos elevados, herencia, membresías ni CREATE/TEMP de base. Ambos con CONNECT y USAGE, solo migrador con CREATE de esquema. Sin permisos de tablas. No continuar a la sección 3 sin revisión y autorización expresa.

## 3. Aprobación de migraciones · exclusivamente con el migrador

Confirmar que la instancia es nueva, las reglas HBA corresponden a esa instancia y el directorio de migraciones contiene los [ocho archivos previstos](../migrations). No intervenir si hay objetos inesperados. Revisar el diff de las migraciones antes de autorizar. En sesión nueva reconstruir las variables `$bin` y `$admin` del paso 2 sin repetir initdb. Ejecutar desde la raíz. El comando de estado se usa después de migrar porque la CLI puede inicializar el historial.

```powershell
$env:NODE_ENV = 'test'
$env:DB_HOST = '127.0.0.1'
$env:DB_PORT = '55432'
$env:DB_NAME = 'lsg_disabled'
$env:DB_TEST_NAME = 'lsg_integration_test'
$env:LSG_ALLOW_TEST_DB = 'lsg_integration_test'
$env:DB_SSL = 'false'
$env:LOG_LEVEL = 'silent'
$env:DB_USER = 'lsg_it_migrator'
if ($env:DB_PASSWORD -or $env:DATABASE_URL -or $env:LSG_IT_PASSWORD) { throw 'Use a clean process' }
try {
  $env:LSG_IT_PASSWORD = [Net.NetworkCredential]::new('',(Read-Host 'Migrator' -AsSecureString)).Password
  npm.cmd run db:integration:migrate
  if ($LASTEXITCODE -ne 0) { throw 'Migration failed' }
  npm.cmd run db:integration:status
  if ($LASTEXITCODE -ne 0) { throw 'Migration status failed' }
} finally {
  $env:LSG_IT_PASSWORD = $null
  $env:LSG_ALLOW_TEST_DB = $null
}
& "$bin\psql.exe" @admin -d lsg_integration_test
```

En psql, exigir los ocho nombres en orden y verificar las 19 tablas más sequelize_meta contra [la referencia](DATABASE.md). Sin seeders no se exige sequelize_data. Revisar las FK e índices únicos antes de conceder DML. Un fallo puede dejar migraciones previas confirmadas. Detener y diagnosticar sin undo automático.

```sql
SELECT current_database(), current_user, inet_server_addr(), inet_server_port();
SELECT name FROM public.sequelize_meta ORDER BY name;
SELECT tablename, tableowner FROM pg_tables WHERE schemaname='public' ORDER BY 1;
SELECT indexname, indexdef FROM pg_indexes WHERE schemaname='public' ORDER BY 1;
SELECT conname, convalidated, pg_get_constraintdef(oid) FROM pg_constraint
WHERE connamespace='public'::regnamespace AND contype IN ('f','u','c','p') ORDER BY 1;
```

Solo tras validar, mantener el migrador como dueño de objetos y bloquear su login entre ventanas de migración. El runner necesita lectura de historial, DML de fixtures y auditoría, y edición solo en los cuatro recursos. No conceder TRUNCATE, DDL ni privilegios sobre futuras tablas automáticamente.

```sql
BEGIN;
GRANT SELECT ON public.sequelize_meta TO lsg_it_runner;
GRANT SELECT (id) ON public.motorcycle_brands, public.motorcycle_segments,
  public.motorcycle_models, public.motorcycle_generations, public.motorcycle_variants,
  public.product_listings, public.product_images, public.product_attributes,
  public.product_compatibilities TO lsg_it_runner;
GRANT SELECT, INSERT, DELETE ON public.roles, public.permissions, public.role_permissions,
  public.users, public.auth_sessions, public.audit_logs TO lsg_it_runner;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products, public.product_identifiers,
  public.product_brands, public.categories TO lsg_it_runner;
ALTER ROLE lsg_it_migrator NOLOGIN;
COMMIT;
SELECT has_schema_privilege('lsg_it_runner','public','CREATE') AS must_be_false,
       has_database_privilege('lsg_it_runner',current_database(),'TEMP') AS must_be_false;
\q
```


El runner solo recibe SELECT de id en las nueve tablas no modificadas para detectar residuos y dependencias antes de borrar. Las otras diez admiten lectura, inserción y borrado de datos sintéticos. Solo las cuatro editables permiten UPDATE. No conceder TEMP, TRUNCATE ni CREATE al runner. Las restricciones de acceso del esquema y las reglas HBA se limitan al clúster dedicado. El migrador queda sin login después del paso anterior. Si necesita otra ventana, pedir autorización al DBA. No ejecutar semillas, undo ni cambios automáticos sobre tablas desconocidas.

### 3.1 Ampliación única propuesta para 4.3.3 a 4.3.5 · Pendiente de aprobación

No ejecutar durante Prompts 14 ni 15. La sección 3 anterior documenta el aprovisionamiento inicial ya realizado. No repetir migraciones ni habilitar al migrador. Antes de aprobar, sincronizar de forma revisada el checkout independiente preservando las modificaciones locales. Comparar el historial exacto con las ocho migraciones y verificar la identidad del proceso, la ruta de datos, los permisos previos del Prompt 9.1, las 19 tablas vacías y la ausencia de manifiesto activo. Si falla alguna condición, detenerse. En una ventana exclusiva, solo tras autorización, usar psql -X -W como lsg_it_admin en 127.0.0.1:55432/lsg_integration_test. Ejecutar el bloque como unidad. La operación no incluye privilegios en producción o desarrollo, permisos de roles del backend ni seeders.

```sql
\set ON_ERROR_STOP on
BEGIN;
SET LOCAL lock_timeout = '5s';
DO $guard$
BEGIN
  IF current_database() <> 'lsg_integration_test' OR current_user <> 'lsg_it_admin'
    OR session_user <> current_user OR inet_server_addr() IS DISTINCT FROM inet '127.0.0.1'
    OR inet_server_port() IS DISTINCT FROM 55432 OR current_setting('server_version_num') <> '180004'
    OR NOT EXISTS (SELECT FROM pg_database WHERE datname=current_database() AND datdba=current_user::regrole)
    OR EXISTS (SELECT FROM pg_database WHERE datname='lsg_disabled')
    OR NOT EXISTS (SELECT FROM pg_roles WHERE rolname='lsg_it_migrator' AND NOT rolcanlogin)
    OR NOT EXISTS (SELECT FROM pg_roles WHERE rolname='lsg_it_runner' AND rolcanlogin
      AND NOT (rolsuper OR rolcreatedb OR rolcreaterole OR rolinherit OR rolreplication OR rolbypassrls))
    OR EXISTS (SELECT FROM pg_auth_members WHERE member='lsg_it_runner'::regrole)
    OR has_database_privilege('lsg_it_runner',current_database(),'CREATE,TEMP')
    OR has_schema_privilege('lsg_it_runner','public','CREATE')
    OR (SELECT count(*) FROM public.sequelize_meta) <> 8
    OR (SELECT count(*) FROM pg_class WHERE relnamespace='public'::regnamespace
      AND relkind='r' AND relowner='lsg_it_migrator'::regrole
      AND relname IN ('product_listings','product_images','product_attributes','product_compatibilities','motorcycle_brands','motorcycle_segments','motorcycle_models','motorcycle_generations','motorcycle_variants')
      AND NOT has_any_column_privilege('lsg_it_runner',oid,'INSERT,UPDATE,REFERENCES,SELECT WITH GRANT OPTION')
      AND NOT EXISTS (SELECT FROM pg_attribute a WHERE a.attrelid=pg_class.oid AND a.attnum>0
        AND NOT a.attisdropped AND a.attname <> 'id' AND has_column_privilege('lsg_it_runner',pg_class.oid,a.attnum,'SELECT'))
      AND has_column_privilege('lsg_it_runner',oid,'id','SELECT')
      AND NOT has_table_privilege('lsg_it_runner',oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN')) <> 9
  THEN RAISE EXCEPTION 'Unexpected integration target or privileges';
  END IF;
END;
$guard$;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_listings, public.product_images,
  public.product_attributes, public.product_compatibilities TO lsg_it_runner;
GRANT SELECT, INSERT, DELETE, UPDATE (updated_at) ON public.motorcycle_brands,
  public.motorcycle_segments, public.motorcycle_models, public.motorcycle_generations,
  public.motorcycle_variants TO lsg_it_runner;
DO $verify$
BEGIN
  IF EXISTS (
    SELECT FROM pg_class c
    WHERE c.relnamespace='public'::regnamespace AND c.relname IN ('product_listings','product_images','product_attributes','product_compatibilities','motorcycle_brands','motorcycle_segments','motorcycle_models','motorcycle_generations','motorcycle_variants')
      AND (NOT has_table_privilege('lsg_it_runner',c.oid,'SELECT')
        OR NOT has_table_privilege('lsg_it_runner',c.oid,'INSERT')
        OR NOT has_table_privilege('lsg_it_runner',c.oid,'DELETE')
        OR has_table_privilege('lsg_it_runner',c.oid,'UPDATE') <> (c.relname LIKE 'product%')
        OR has_table_privilege('lsg_it_runner',c.oid,'TRUNCATE,TRIGGER,MAINTAIN,DELETE WITH GRANT OPTION')
        OR has_any_column_privilege('lsg_it_runner',c.oid,'REFERENCES,SELECT WITH GRANT OPTION,INSERT WITH GRANT OPTION,UPDATE WITH GRANT OPTION')
        OR (c.relname LIKE 'motorcycle%' AND ARRAY(
          SELECT a.attname FROM pg_attribute a WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped
            AND has_column_privilege('lsg_it_runner',c.oid,a.attnum,'UPDATE')) <> ARRAY['updated_at']::name[]))
  ) THEN RAISE EXCEPTION 'Runner permissions incomplete or delegable';
  END IF;
END;
$verify$;
COMMIT;
```

Si se interrumpe antes de COMMIT, cerrar la sesión sin confirmar y revisar. Si se desconoce el resultado, inspeccionar antes de reintentar. Tras aprobación y aplicación, seis tablas de autenticación y auditoría mantienen SELECT, INSERT y DELETE. Las cinco de motos requieren además UPDATE solo en updated_at para [FOR SHARE](https://www.postgresql.org/docs/18/sql-select.html). Este permiso también permite escribir esa columna. Ocho tablas de producto son editables y sequelize_meta sigue en solo lectura. El borrado del listing se requiere para la limpieza selectiva del fixture antes de products, no hay DELETE comercial. No ejecutar el bloque histórico del Prompt 9.1 que presupone la matriz anterior. El control actualizado de test-schema.cjs rechaza la matriz anterior y permisos excesivos.

## 4. Aprobación de escrituras de prueba

Para esta revisión exigir primero la sección 3.1 aprobada y aplicada. Confirmar que no hay otra ejecución, otro proceso escribiendo ni manifiesto sin resolver. En una sesión limpia reutilizar únicamente las variables de proceso siguientes. Nunca poner LSG_IT_PASSWORD, LSG_ALLOW_TEST_DB ni el secreto de firma de la corrida en .env. Los valores de contraseña se introducen de forma interactiva. No habilitar trazas de PowerShell ni imprimir el entorno.

```powershell
$ErrorActionPreference = 'Stop'
if ($env:DB_PASSWORD -or $env:DATABASE_URL -or $env:LSG_IT_PASSWORD) { throw 'Use a clean process' }
if (Test-Path -LiteralPath '.lsg-runs\active.jsonl') { throw 'Review interrupted run' }
$env:NODE_ENV = 'test'
$env:DB_HOST = '127.0.0.1'
$env:DB_PORT = '55432'
$env:DB_NAME = 'lsg_disabled'
$env:DB_TEST_NAME = 'lsg_integration_test'
$env:DB_SSL = 'false'
$env:LOG_LEVEL = 'silent'
```

```powershell
$env:DB_USER = 'lsg_it_runner'
try {
  $env:LSG_IT_PASSWORD = [Net.NetworkCredential]::new('',(Read-Host 'Runner' -AsSecureString)).Password
  $bytes = New-Object byte[] 64
  $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
  try {
    $rng.GetBytes($bytes)
    $env:JWT_SECRET = [Convert]::ToBase64String($bytes)
  } finally {
    $rng.Dispose()
    [Array]::Clear($bytes, 0, $bytes.Length)
  }
  $env:LSG_ALLOW_TEST_DB = 'lsg_integration_test'
  npm.cmd run test:postgres
  if ($LASTEXITCODE -ne 0) { throw 'Inspect test run and fixture manifest' }
} finally {
  $env:LSG_IT_PASSWORD = $null
  $env:JWT_SECRET = $null
  $env:LSG_ALLOW_TEST_DB = $null
}
```


`npm run test:postgres` usa el [perfil específico](../vitest.postgres.config.mts) y crea registros sintéticos de permisos, rol, usuario, sesión, marcas, categorías, productos, identificadores, listings, imágenes, atributos, motocicletas, compatibilidades y auditoría. Las solicitudes confirman y revierten transacciones independientes. No ejecutar si no se autorizan tanto esos cambios como su limpieza selectiva. `npm test` queda separado, sin conexiones PostgreSQL.

La suite ampliada espera 30 casos (17 originales, siete de listings y medios, tres de compatibilidad y tres de lectura pública con fixtures sintéticos). Los permisos RBAC se crean como fixtures, sin el seeder comercial. Verificar al terminar el resumen sin omisiones, cero filas en las 19 tablas de negocio, ocho entradas exactas de historial, esquema y privilegios intactos, migrador sin login y manifiesto archivado con evento clean. El hook de fixtures registra los cuatro recursos y las cinco tablas de motos con clave y fecha de creación. El borrado revisa primero la propiedad de todas las filas y elimina auditorías, compatibilidades, imágenes, atributos, listings e identificadores antes del producto. Retirar variantes antes de generaciones, modelos, segmentos y marcas de motos. No realizar llamadas Firebase.

## 5. Interrupciones y recuperación

El [gestor de fixtures](../tests/integration/fixtures.ts) mantiene una transacción observadora con bloqueo consultivo exclusivo y un manifiesto local ignorado por Git. `planned` es una intención. `candidate` refleja una inserción observada y un posible commit, nunca una autorización de recuperación. La limpieza coteja claves simples o compuestas y marcas de creación con la memoria de la ejecución, dentro de una transacción con bloqueos. Si todo queda vacío, se archiva el manifiesto con el UUID. No importar automáticamente un manifiesto anterior.

1. Si hay interrupción o error, conservar `.lsg-runs/active.jsonl` y detener nuevos intentos. Comprobar que el proceso terminó y que se liberó el bloqueo. No borrar el archivo para eludir la protección.
2. Desde psql en la instancia dedicada, comprobar destino, rol, puerto y esquema. Consultar únicamente conteos de las 19 tablas y contrastar en privado claves y marcas temporales con el manifiesto. Una intención sin confirmación puede corresponder a un rollback. Un cierre entre commit y registro también puede dejar filas sin evidencia local suficiente.
3. Si hay registros dudosos, no borrar nada. Investigar dependencias y cascadas. Solicitar aprobación específica para cada recuperación selectiva. No usar TRUNCATE, sync, restauración ni eliminación global. Si la base está íntegramente vacía y el manifiesto quedó activo, documentar y autorizar su archivo manual antes de reintentar.
4. Tras recuperación, confirmar 19 tablas vacías, ocho migraciones, roles y permisos correctos y ausencia de otra ejecución. No tocar las bases de 5432.

## 6. Arranque posterior y parada

Usar exclusivamente el directorio dedicado creado en el paso 2. Revisar antes PG_VERSION, postgresql.conf y pg_hba.conf. No reinicializar y no arrancar si el puerto ya está ocupado.

```powershell
$bin = 'C:\Program Files\PostgreSQL\18\bin'
$data = Join-Path $env:LOCALAPPDATA 'LSG-Integration-PG18'
if ((Get-Content -LiteralPath (Join-Path $data 'PG_VERSION') -Raw).Trim() -ne '18') { throw 'Unexpected cluster' }
if (Get-NetTCPConnection -State Listen | Where-Object LocalPort -eq 55432) { throw 'Port in use' }
& "$bin\pg_ctl.exe" -D $data -l (Join-Path $data 'startup.log') -w start
if ($LASTEXITCODE -ne 0) { throw 'Startup failed' }
& "$bin\pg_ctl.exe" -D $data status
```

Para detener después de cerrar psql y terminar todas las pruebas, confirmar de nuevo el directorio y el puerto. Ejecutar en la misma sesión:

```powershell
& "$bin\pg_ctl.exe" -D $data -m smart -w stop
if ($LASTEXITCODE -ne 0) { throw 'Review remaining sessions' }
```

Cerrar la sesión aislada. El procedimiento no registra un servicio Windows ni modifica el arranque de otras instancias.
