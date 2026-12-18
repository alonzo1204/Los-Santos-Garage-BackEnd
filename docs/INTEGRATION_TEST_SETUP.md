# Integración aislada en Windows · PostgreSQL 18

**Solo se autorizó la implementación del código. Esta guía no autoriza crear infraestructura, ejecutar migraciones ni ejecutar pruebas persistentes.** Los comandos son para etapas posteriores, en orden y con aprobaciones separadas. Se verificaron contra los archivos del repositorio, sin ejecutar PostgreSQL. Detenerse ante cualquier discrepancia.

## 1. Arquitectura y requisitos

| Entorno | Destino | Política |
|---|---|---|
| Desarrollo | lsg_development, puerto 5432 | Mantener intacto |
| Base preexistente | lsg-test | Prohibido conectarse, migrar o probar allí. Contiene tablas ajenas |
| Integración | 127.0.0.1:55432, lsg_integration_test, esquema public | Instancia independiente. Único destino de esta guía |
| Reserva | lsg_disabled | Debe permanecer inexistente |

Usar Windows, PowerShell, PostgreSQL 18 con initdb, pg_ctl y psql, Node.js 24 y dependencias del lockfile ya instaladas. Abrir una sesión **no elevada** con cuenta local dedicada, permisos exclusivos sobre el directorio de datos y un checkout de confianza sin archivos de entorno privados. No heredar credenciales de desarrollo o producción, variables PG de conexión, DATABASE_URL ni DB_PASSWORD. Utilizar secretos independientes. Restringir por política de red el acceso del proceso de pruebas a otros servidores y al puerto 5432. La política de la aplicación no sustituye al aislamiento del sistema operativo.

[La política](../src/config/test-target.cjs) valida destino, contraseña exclusiva de proceso, identidad de sesión y usuario, propietarios, versión, ruta de búsqueda y privilegios. [El inventario](../src/config/test-schema.cjs) exige que el migrador vea una base vacía o un prefijo exacto y coherente de las ocho migraciones. El ejecutor requiere todas, 19 tablas de negocio vacías, sequelize_meta, permisos acotados, índices críticos y restricciones. No se admite sequelize_data ni se necesitan seeders.

No llamar directamente a sequelize-cli, npx ni binarios alternativos. Los [scripts del repositorio](../package.json) pasan por [un validador previo](../src/config/db-command.cjs) que rechaza argumentos extra, URLs, archivos alternativos, rutas y entornos no autorizados. Una herramienta externa que omita la configuración del repositorio queda fuera de ese control. No compartir las credenciales del administrador con Node.

## 2. Aprobación de infraestructura · una sola vez

Ejecutar desde la raíz del backend. Conservar la sesión para los siguientes pasos autorizados. Cada bloque SQL se usa en la consola interactiva psql indicada. El primer bloque **solo** puede escribir la configuración del directorio nuevo. Si existe o falla la inicialización, detenerse y revisar. Nunca redirigir al directorio del servicio de desarrollo.

```powershell
$ErrorActionPreference = 'Stop'
$bin = 'C:\Program Files\PostgreSQL\18\bin'
$data = Join-Path $env:LOCALAPPDATA 'LSG-Integration-PG18'
if (Test-Path -LiteralPath $data) { throw 'Existing directory' }
if (Get-NetTCPConnection -State Listen | Where-Object LocalPort -eq 55432) { throw 'Port in use' }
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
SELECT line_number, error FROM pg_hba_file_rules WHERE error IS NOT NULL;
```

Solo si las comprobaciones son correctas y no hay errores HBA, en esa sesión psql:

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
\q
```

Esperar cero tablas, UTF8, proveedor c y ambos valores regionales `Spanish_Peru.1252`, como en desarrollo. Detenerse si el sistema no admite esa configuración. Ver [initdb](https://www.postgresql.org/docs/18/app-initdb.html) y [psql](https://www.postgresql.org/docs/18/app-psql.html).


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

## 4. Aprobación de escrituras de prueba

Confirmar que no hay otra ejecución, otro proceso escribiendo ni manifiesto sin resolver. En una sesión limpia reutilizar únicamente las variables de proceso siguientes. Nunca poner LSG_IT_PASSWORD, LSG_ALLOW_TEST_DB ni el secreto de firma de la corrida en .env. Los valores de contraseña se introducen de forma interactiva. No habilitar trazas de PowerShell ni imprimir el entorno.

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


`npm run test:postgres` usa el [perfil específico](../vitest.postgres.config.mts) y crea registros sintéticos de permisos, rol, usuario, sesión, marcas, categorías, productos, identificadores y auditoría. Las solicitudes confirman y revierten transacciones independientes. No ejecutar si no se autorizan tanto esos cambios como su limpieza selectiva. `npm test` queda separado, sin conexiones PostgreSQL.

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
