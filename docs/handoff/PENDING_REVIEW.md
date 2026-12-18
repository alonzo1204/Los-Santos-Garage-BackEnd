# Decisión y plan PostgreSQL · 17 de diciembre de 2026

**Propuesta exclusivamente documental. Ningún comando de este plan se ejecutó.** No copiar en el clúster actual ni ejecutar en bloque. Cada etapa tiene una autorización independiente. [Evidencia](TEST_RESULTS.md) · [Revisión de suite](LATEST_IMPLEMENTATION.md).

## A. Reutilizar lsg-test — descartada en su estado actual

El nombre y el propietario de una base no demuestran su finalidad. Las 13 tablas de otro rol tienen estadísticas positivas y una estructura incompatible. Conservar intactas ambas bases existentes. Reconsiderar solo con identificación documental, confirmación del responsable, aislamiento exclusivo demostrado y revisión independiente del esquema e historial. No cambiar su propietario, permisos o datos para hacer pasar las comprobaciones.

## B. lsg_integration_test — recomendada en un clúster separado

Un segundo clúster local PostgreSQL 18 en `127.0.0.1:55432` permite roles propios sin alterar el servidor 5432. En el actual, PUBLIC ya tiene CONNECT en ambas bases. Revocarlo solo a un nuevo rol no elimina ese acceso heredado. Consultar [privilegios PostgreSQL 18](https://www.postgresql.org/docs/18/ddl-priv.html) y [orden de reglas HBA](https://www.postgresql.org/docs/18/auth-pg-hba-conf.html).

Los roles propuestos no existen en 5432. No crearlos allí ni reutilizar contraseñas. El rol de ejecución no debe recibir credenciales de desarrollo ni producción. Separar también la cuenta del sistema operativo, el directorio de trabajo y el almacén de secretos. Usar un checkout sin .env privado. Bloquear desde ese proceso los destinos externos y 5432 mediante política de red o un entorno aislado. Una segunda instancia por sí sola no aísla un proceso que ya tiene acceso a otros secretos. No se inspeccionó producción.

## Autorización 1 · Adaptar código en una entrega futura

- [test-target.cjs](../../src/config/test-target.cjs), [database.ts](../../src/config/database.ts), [env.ts](../../src/config/env.ts), [.env.example](../../.env.example) y [CLI](../../src/config/sequelize.cjs). Reemplazar el destino anterior, sin admitir 5432 como alternativa. Compartir una sola política con [Vitest persistente](../../vitest.postgres.config.mts) y [la suite](../../tests/integration/products.postgres.test.ts). Mantener la [suite normal](../../vitest.config.mts) sin acceso a PostgreSQL.
- Exigir variables explícitas del proceso antes de cargar dotenv. Impedir en test la herencia del entorno privado, la selección de otro entorno CLI y URLs alternativas. CLI solo con `lsg_it_migrator`, pruebas solo con `lsg_it_runner`. El nombre de aplicación de reserva será `lsg_disabled`, base inexistente deliberadamente para que cualquier fallback falle.
- Antes del uso, validar host, puerto, nombre y rol. Al conectar, comprobar base, esquema public, current_user, session_user, IP y puerto reales. Comprobar propietario `lsg_it_admin`, ausencia de permisos elevados, tablas y propietario de objetos esperados. Rechazar nombres y esquemas ajenos. Antes de migrar, exigir base limpia o prefijo exacto de migraciones aprobado. Antes de probar exigir las ocho y las 19 tablas, comprobar restricciones y una ejecución exclusiva. No confiar solo en NODE_ENV.
- Incorporar los cambios de [seguridad y cobertura física](LATEST_IMPLEMENTATION.md), probar rechazos con dobles y actualizar AGENTS.md y la configuración documentada en la misma entrega. Los comandos siguientes son para esa versión futura, incompatibles con `c5b32f3`.

## Autorización 2 · Aprovisionar exclusivamente la nueva instancia

PowerShell bajo cuenta local dedicada sin privilegios administrativos. Verificar que el puerto y el directorio son nuevos y que la ruta queda fuera del repositorio. Se constató la presencia de los tres ejecutables en la instalación local. No se comprobó disponibilidad futura del puerto. Una sola sesión PowerShell aislada para los bloques. Abortar ante cualquier error. No modificar el servicio existente.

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

## Autorización 3 · Migrar y verificar el nuevo destino

Desde el checkout de integración ya adaptado, con dependencias disponibles. Proporcionar credenciales interactivamente, sin guardarlas ni mostrar el entorno. Los comandos siguientes no instalan dependencias. La validación de CLI es un requisito previo. No usar status como diagnóstico inicial porque puede inicializar almacenamiento. Confirmar el conjunto de archivos y detenerse si hay diferencias.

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
$expected = @(
  '20261125160506-create-roles.js',
  '20261125160910-create-users.js',
  '20261126155013-create-permissions.js',
  '20261126155025-create-role-permissions.js',
  '20261126155029-create-auth-sessions.js',
  '20261126155034-create-audit-logs.js',
  '20261126200734-create-motorcycle-catalog.js',
  '20261127121444-create-product-management.js'
)
$actual = @(Get-ChildItem -LiteralPath migrations -File | Sort-Object Name | Select-Object -ExpandProperty Name)
if (Compare-Object $expected $actual -SyncWindow 0) { throw 'Unexpected migrations' }
try {
  $env:DB_PASSWORD = [Net.NetworkCredential]::new('',(Read-Host 'Migrator' -AsSecureString)).Password
  npm.cmd run db:migrate -- --env test --to 20261127121444-create-product-management.js
  if ($LASTEXITCODE -ne 0) { throw 'Migration failed' }
  npm.cmd run db:migrate:status -- --env test
  if ($LASTEXITCODE -ne 0) { throw 'Migration status failed' }
} finally {
  $env:DB_PASSWORD = $null
  $env:LSG_ALLOW_TEST_DB = $null
}
& "$bin\psql.exe" @admin -d lsg_integration_test
```

En psql, exigir los ocho nombres en orden y verificar las 19 tablas más sequelize_meta contra [la referencia](TEST_RESULTS.md). Sin seeders no se exige sequelize_data. Revisar las FK e índices únicos antes de conceder DML. Un fallo puede dejar migraciones previas confirmadas. Detener y diagnosticar sin undo automático.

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

## Autorización 4 · Pruebas persistentes y limpieza acotada

Solo con la revisión de aislamiento y limpieza terminada. Se autorizan por separado los commits internos de preparación de rol, permisos faltantes, asignaciones, usuario y sesión sintéticos, las altas, ediciones, cambios de estado y eliminación de identificadores, las escrituras de auditoría, las carreras y los rollbacks. La limpieza debe limitarse a identificadores verificados de la corrida. No hay autorización para vaciar tablas ni borrar registros preexistentes.

```powershell
$env:DB_USER = 'lsg_it_runner'
try {
  $env:DB_PASSWORD = [Net.NetworkCredential]::new('',(Read-Host 'Runner' -AsSecureString)).Password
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
  $env:DB_PASSWORD = $null
  $env:JWT_SECRET = $null
  $env:LSG_ALLOW_TEST_DB = $null
}
```

Con la ejecución detenida, revisar las filas sintéticas residuales por manifiesto y comparar con los conteos iniciales. No imprimir datos. Si hay residuos, exigir aprobación para su limpieza selectiva. Para detener solo la instancia nueva, tras verificar el directorio de datos y ausencia de operaciones en curso:

```powershell
& "$bin\pg_ctl.exe" -D $data -m smart -w stop
```

Cerrar la sesión de PowerShell aislada. Conservar ambas bases originales intactas. No usar este procedimiento sobre desarrollo o producción.
