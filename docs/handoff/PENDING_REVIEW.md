# Prompt 9 · Ventana de migración · 18 de diciembre de 2026

En el repositorio principal, copiar el primer bloque completo en una sesión nueva de Windows PowerShell 5.1 abierta con powershell.exe -NoProfile, sin elevar y sin transcripción. Solo para el estado previo a la primera migración. Este bloque integra la revalidación 8.3 y la sección 3 de la guía hasta abrir psql de administración. No ejecutar los bloques históricos. Introducir las claves únicamente en sus prompts privados. Si hay error o STOP, no reintentar ni ejecutar status, undo, GRANT o recuperación. Conservar la última migración confirmada y el error sin secretos.

```powershell
& {
$ErrorActionPreference = 'Stop'
if (([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { throw 'Use a non-elevated console' }
Set-Location (Join-Path $env:LOCALAPPDATA 'LSG-Integration-Tests')
$head = git rev-parse HEAD
if ($LASTEXITCODE -or $head -ne '8dad4c83e81cd36fa4390132c6df80c418c52077') { throw 'Review checkout' }
$changes = git status --porcelain --untracked-files=all
if ($LASTEXITCODE -or ($changes | Where-Object { $_ -notmatch '^ M (AGENTS\.md|docs/INTEGRATION_TEST_SETUP\.md)$' })) { throw 'Unexpected changes' }
if ((Test-Path .lsg-runs) -and (Get-ChildItem .lsg-runs -Force)) { throw 'Review journal' }
if (Get-ChildItem -Force -File -Recurse | Where-Object Name -Match '^(\.env(?!\.example$)($|\.)|\.npmrc$|pgpass.conf$|\.pgpass$|\.pg_service.conf$)') { throw 'Private file' }
if ([Environment]::GetEnvironmentVariables().Keys | Where-Object { $_ -match '^(JWT|AWS_|.*PASSWORD|.*SECRET|.*TOKEN|LOG_LEVEL$)' }) { throw 'Use clean session' }
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $env:LOCALAPPDATA 'LSG-Integration-Tests')
if ([Environment]::GetEnvironmentVariables().Keys | Where-Object { $_ -match '^(PG|DB_|LSG_|DATABASE_URL|NODE_OPTIONS|NODE_PATH|NODE_ENV)' }) { throw 'Use a clean console' }
if (Test-Path "$env:APPDATA\postgresql\pgpass.conf") { throw 'Unexpected password file' }
$bin = 'C:\Program Files\PostgreSQL\18\bin'
$data = Join-Path $env:LOCALAPPDATA 'LSG-Integration-PG18'
$expected = $data.Replace('\','/').Replace("'","''")
$base = @('-X','-W','-q','-A','-t','-v','ON_ERROR_STOP=1','-h','127.0.0.1','-p','55432')
$identity = @'
inet_server_addr() = inet '127.0.0.1' AND inet_server_port()=55432
AND current_setting('server_version_num')='180004'
AND current_user=session_user AND current_setting('transaction_read_only')='on'
'@
$admin = @'
AND current_setting('listen_addresses')='127.0.0.1'
AND current_setting('password_encryption')='scram-sha-256'
AND (SELECT count(*)=4 AND bool_and(datname IN ('postgres','template0','template1','lsg_integration_test')) FROM pg_database)
AND EXISTS (SELECT FROM pg_database WHERE datname='lsg_integration_test'
 AND pg_get_userbyid(datdba)='lsg_it_admin' AND pg_encoding_to_char(encoding)='UTF8'
 AND datlocprovider='c' AND datcollate='Spanish_Peru.1252' AND datctype='Spanish_Peru.1252')
AND (SELECT count(*)=3 AND bool_and(rolcanlogin AND rolpassword IS NOT NULL
 AND rolpassword LIKE 'SCRAM-SHA-256$%' AND rolsuper=(rolname='lsg_it_admin'))
 FROM pg_authid WHERE rolname IN ('lsg_it_admin','lsg_it_migrator','lsg_it_runner'))
AND NOT EXISTS (SELECT FROM pg_roles WHERE rolname !~ '^pg_' AND rolname NOT IN ('lsg_it_admin','lsg_it_migrator','lsg_it_runner'))
AND NOT EXISTS (SELECT FROM pg_auth_members m JOIN pg_roles r ON r.oid=m.member
 WHERE r.rolname IN ('lsg_it_admin','lsg_it_migrator','lsg_it_runner'))
AND (SELECT count(*)=4 AND count(error)=0 AND count(*) FILTER (WHERE
 type='host' AND options IS NULL AND CASE rule_number
 WHEN 1 THEN database=ARRAY['postgres','lsg_integration_test'] AND user_name=ARRAY['lsg_it_admin']
 AND address='127.0.0.1' AND netmask='255.255.255.255' AND auth_method='scram-sha-256'
 WHEN 2 THEN database=ARRAY['lsg_integration_test'] AND user_name=ARRAY['lsg_it_migrator','lsg_it_runner']
 AND address='127.0.0.1' AND netmask='255.255.255.255' AND auth_method='scram-sha-256'
 WHEN 3 THEN database=ARRAY['all'] AND user_name=ARRAY['all'] AND address='0.0.0.0' AND netmask='0.0.0.0' AND auth_method='reject'
 WHEN 4 THEN database=ARRAY['all'] AND user_name=ARRAY['all'] AND address='::' AND netmask='::' AND auth_method='reject'
 ELSE false END)=4 FROM pg_hba_file_rules)
AND NOT EXISTS (SELECT FROM pg_namespace n CROSS JOIN LATERAL aclexplode(n.nspacl) a
 JOIN pg_roles r ON r.oid=a.grantee WHERE n.nspname='public' AND r.rolname IN ('lsg_it_migrator','lsg_it_runner'))
'@
$restricted = @'
AND current_schema()='public' AND current_schemas(false)=ARRAY['public']::name[]
AND current_setting('search_path')='public'
AND (SELECT pg_get_userbyid(nspowner)='pg_database_owner' FROM pg_namespace WHERE nspname='public')
AND (SELECT NOT (rolsuper OR rolcreatedb OR rolcreaterole OR rolinherit OR rolreplication OR rolbypassrls)
 FROM pg_roles WHERE rolname=current_user)
AND has_database_privilege(current_database(),'CONNECT')
AND NOT has_database_privilege(current_database(),'CREATE,TEMP')
AND has_schema_privilege('public','USAGE')
AND has_schema_privilege('public','CREATE')=(current_user='lsg_it_migrator')
AND NOT EXISTS (SELECT FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname !~ '^pg_' AND n.nspname <> 'information_schema'
 AND (c.relkind IN ('r','p','f','v','m','S') OR lower(c.relname) IN ('sequelize_meta','sequelize_data','sequelizemeta')))
'@
foreach ($role in 'lsg_it_admin','lsg_it_migrator','lsg_it_runner') {
  $p = Get-Content -LiteralPath "$data\postmaster.pid"
  $l = @(Get-NetTCPConnection -State Listen | Where-Object LocalPort -eq 55432)
  if ($l.Count -ne 1 -or $l[0].LocalAddress -ne '127.0.0.1' -or $p[0] -ne $l[0].OwningProcess -or
      (Get-Process -Id $l[0].OwningProcess).Path -ne "$bin\postgres.exe" -or $p[1].Replace('/','\') -ne $data) { throw 'Unexpected instance' }
  $db = 'lsg_integration_test'
  $checks = $restricted
  if ($role -eq 'lsg_it_admin') {
    $db = 'postgres'
    $checks = "AND lower(replace(current_setting('data_directory'),chr(92),'/'))=lower('$expected') AND lower(replace(current_setting('hba_file'),chr(92),'/'))=lower('$expected/pg_hba.conf') " + $admin
  }
  $query = "BEGIN READ ONLY; SELECT ($identity AND current_user='$role' AND current_database()='$db' $checks); ROLLBACK;"
  Write-Host "Autenticar $role"
  $result = & "$bin\psql.exe" @base -U $role -d $db -c $query
  if ($LASTEXITCODE -ne 0 -or ($result -join '') -cne 't') { throw "STOP $role" }
  Write-Host "PASS $role"
}

$admin = @('-X','-v','ON_ERROR_STOP=1','-h','127.0.0.1','-p','55432','-U','lsg_it_admin','-W')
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
  if ([string]::IsNullOrWhiteSpace($env:LSG_IT_PASSWORD)) { throw 'Missing credential' }
  npm.cmd run db:integration:migrate
  if ($LASTEXITCODE -ne 0) { throw 'Migration failed' }
  npm.cmd run db:integration:status
  if ($LASTEXITCODE -ne 0) { throw 'Migration status failed' }
} finally {
  $env:LSG_IT_PASSWORD = $null
  $env:LSG_ALLOW_TEST_DB = $null
  foreach ($key in 'NODE_ENV','DB_HOST','DB_PORT','DB_NAME','DB_TEST_NAME','DB_SSL','LOG_LEVEL','DB_USER') {
    [Environment]::SetEnvironmentVariable($key,$null,'Process')
  }
}
& "$bin\psql.exe" @admin -d lsg_integration_test

if ($LASTEXITCODE) { throw 'Post-migration review failed' }
}
```

Si hay ocho entradas up y psql abre en lsg_integration_test, ejecutar solo este bloque en psql. Comprobar identidad lsg_it_admin en 127.0.0.1:55432. Las consultas devuelven metadatos y conteos, sin filas de negocio.

```sql
\pset pager off
BEGIN READ ONLY;
SELECT current_database(), current_user, inet_server_addr(), inet_server_port();
SELECT name FROM public.sequelize_meta ORDER BY name;
SELECT tablename, tableowner FROM pg_tables WHERE schemaname='public' ORDER BY 1;
SELECT indexname, indexdef FROM pg_indexes WHERE schemaname='public' ORDER BY 1;
SELECT conname, convalidated, pg_get_constraintdef(oid) FROM pg_constraint
WHERE connamespace='public'::regnamespace AND contype IN ('f','u','c','p') ORDER BY 1;

SELECT c.relname, c.relkind, pg_get_userbyid(c.relowner) AS owner, c.relrowsecurity
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname !~ '^pg_' AND n.nspname <> 'information_schema'
AND c.relkind IN ('r','p','f','v','m','S') ORDER BY 1;
SELECT table_name, string_agg(column_name, ', ' ORDER BY ordinal_position) FILTER (WHERE is_nullable='NO') AS required
FROM information_schema.columns WHERE table_schema='public' GROUP BY table_name ORDER BY 1;
SELECT indexrelid::regclass AS invalid_index FROM pg_index i JOIN pg_class t ON t.oid=i.indrelid
WHERE t.relnamespace='public'::regnamespace AND NOT (indisvalid AND indisready AND indislive);
SELECT format('SELECT %L AS table_name, count(*) AS rows FROM public.%I',tablename,tablename)
FROM pg_tables WHERE schemaname='public' ORDER BY tablename
\gexec
ROLLBACK;
\q
```

Enviar el estado de las ocho migraciones y los resultados sin credenciales ni rutas personales. Comparar los 20 objetos ordinarios de lsg_it_migrator, sin RLS, el historial exacto de ocho nombres y 19 conteos cero. Contrastar las definiciones y columnas obligatorias con cada migración. Exigir PK, FK, UNIQUE, CHECK e índices válidos, incluidas las cinco claves críticas de src/config/test-schema.cjs. Sin sequelize_data ni objetos adicionales.

**Parar aquí hasta completar la revisión.** Solo si es satisfactoria corresponde la transacción exacta de la sección 3 con GRANT limitados y NOLOGIN del migrador. Validar después privilegios efectivos por columna y tabla, ausencia de privilegios elevados, membresías, DDL y TEMP, y estado de los tres roles. No iniciar Prompt 10.

## Historial

# Prompt 8.3 · Intervención privada · 18 de diciembre de 2026

Abrir Windows PowerShell sin elevar, sin perfil ni transcripción. Ejecutar **solo este bloque**, sin repetir la inicialización. Introducir cada clave únicamente en el prompt local de psql. El administrador entra en postgres del clúster 55432 para revisar ACL residuales, inventario de bases, propietario, UTF8, proveedor c, Spanish_Peru.1252, reglas HBA y los tres verificadores SCRAM mediante un booleano. Migrador y runner entran en lsg_integration_test para validar autenticación, permisos mínimos, search_path y ausencia de relaciones e historiales. No se imprimen verificadores ni valores privados.

```powershell
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $env:LOCALAPPDATA 'LSG-Integration-Tests')
if ([Environment]::GetEnvironmentVariables().Keys | Where-Object { $_ -match '^(PG|DB_|LSG_|DATABASE_URL|NODE_OPTIONS|NODE_PATH)' }) { throw 'Use a clean console' }
if (Test-Path "$env:APPDATA\postgresql\pgpass.conf") { throw 'Unexpected password file' }
$bin = 'C:\Program Files\PostgreSQL\18\bin'
$data = Join-Path $env:LOCALAPPDATA 'LSG-Integration-PG18'
$expected = $data.Replace('\','/').Replace("'","''")
$base = @('-X','-W','-q','-A','-t','-v','ON_ERROR_STOP=1','-h','127.0.0.1','-p','55432')
$identity = @'
inet_server_addr() = inet '127.0.0.1' AND inet_server_port()=55432
AND current_setting('server_version_num')='180004'
AND current_user=session_user AND current_setting('transaction_read_only')='on'
'@
$admin = @'
AND current_setting('listen_addresses')='127.0.0.1'
AND current_setting('password_encryption')='scram-sha-256'
AND (SELECT count(*)=4 AND bool_and(datname IN ('postgres','template0','template1','lsg_integration_test')) FROM pg_database)
AND EXISTS (SELECT FROM pg_database WHERE datname='lsg_integration_test'
 AND pg_get_userbyid(datdba)='lsg_it_admin' AND pg_encoding_to_char(encoding)='UTF8'
 AND datlocprovider='c' AND datcollate='Spanish_Peru.1252' AND datctype='Spanish_Peru.1252')
AND (SELECT count(*)=3 AND bool_and(rolcanlogin AND rolpassword IS NOT NULL
 AND rolpassword LIKE 'SCRAM-SHA-256$%' AND rolsuper=(rolname='lsg_it_admin'))
 FROM pg_authid WHERE rolname IN ('lsg_it_admin','lsg_it_migrator','lsg_it_runner'))
AND NOT EXISTS (SELECT FROM pg_roles WHERE rolname !~ '^pg_' AND rolname NOT IN ('lsg_it_admin','lsg_it_migrator','lsg_it_runner'))
AND NOT EXISTS (SELECT FROM pg_auth_members m JOIN pg_roles r ON r.oid=m.member
 WHERE r.rolname IN ('lsg_it_admin','lsg_it_migrator','lsg_it_runner'))
AND (SELECT count(*)=4 AND count(error)=0 AND count(*) FILTER (WHERE
 type='host' AND options IS NULL AND CASE rule_number
 WHEN 1 THEN database=ARRAY['postgres','lsg_integration_test'] AND user_name=ARRAY['lsg_it_admin']
 AND address='127.0.0.1' AND netmask='255.255.255.255' AND auth_method='scram-sha-256'
 WHEN 2 THEN database=ARRAY['lsg_integration_test'] AND user_name=ARRAY['lsg_it_migrator','lsg_it_runner']
 AND address='127.0.0.1' AND netmask='255.255.255.255' AND auth_method='scram-sha-256'
 WHEN 3 THEN database=ARRAY['all'] AND user_name=ARRAY['all'] AND address='0.0.0.0' AND netmask='0.0.0.0' AND auth_method='reject'
 WHEN 4 THEN database=ARRAY['all'] AND user_name=ARRAY['all'] AND address='::' AND netmask='::' AND auth_method='reject'
 ELSE false END)=4 FROM pg_hba_file_rules)
AND NOT EXISTS (SELECT FROM pg_namespace n CROSS JOIN LATERAL aclexplode(n.nspacl) a
 JOIN pg_roles r ON r.oid=a.grantee WHERE n.nspname='public' AND r.rolname IN ('lsg_it_migrator','lsg_it_runner'))
'@
$restricted = @'
AND current_schema()='public' AND current_schemas(false)=ARRAY['public']::name[]
AND current_setting('search_path')='public'
AND (SELECT pg_get_userbyid(nspowner)='pg_database_owner' FROM pg_namespace WHERE nspname='public')
AND (SELECT NOT (rolsuper OR rolcreatedb OR rolcreaterole OR rolinherit OR rolreplication OR rolbypassrls)
 FROM pg_roles WHERE rolname=current_user)
AND has_database_privilege(current_database(),'CONNECT')
AND NOT has_database_privilege(current_database(),'CREATE,TEMP')
AND has_schema_privilege('public','USAGE')
AND has_schema_privilege('public','CREATE')=(current_user='lsg_it_migrator')
AND NOT EXISTS (SELECT FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname !~ '^pg_' AND n.nspname <> 'information_schema'
 AND (c.relkind IN ('r','p','f','v','m','S') OR lower(c.relname) IN ('sequelize_meta','sequelize_data','sequelizemeta')))
'@
foreach ($role in 'lsg_it_admin','lsg_it_migrator','lsg_it_runner') {
  $p = Get-Content -LiteralPath "$data\postmaster.pid"
  $l = @(Get-NetTCPConnection -State Listen | Where-Object LocalPort -eq 55432)
  if ($l.Count -ne 1 -or $l[0].LocalAddress -ne '127.0.0.1' -or $p[0] -ne $l[0].OwningProcess -or
      (Get-Process -Id $l[0].OwningProcess).Path -ne "$bin\postgres.exe" -or $p[1].Replace('/','\') -ne $data) { throw 'Unexpected instance' }
  $db = 'lsg_integration_test'
  $checks = $restricted
  if ($role -eq 'lsg_it_admin') {
    $db = 'postgres'
    $checks = "AND lower(replace(current_setting('data_directory'),chr(92),'/'))=lower('$expected') AND lower(replace(current_setting('hba_file'),chr(92),'/'))=lower('$expected/pg_hba.conf') " + $admin
  }
  $query = "BEGIN READ ONLY; SELECT ($identity AND current_user='$role' AND current_database()='$db' $checks); ROLLBACK;"
  Write-Host "Autenticar $role"
  $result = & "$bin\psql.exe" @base -U $role -d $db -c $query
  if ($LASTEXITCODE -ne 0 -or ($result -join '') -cne 't') { throw "STOP $role" }
  Write-Host "PASS $role"
}
```

Comunicar solo los tres PASS o el primer STOP y confirmar sin revelar claves que son nuevas, distintas y ajenas a desarrollo. Si falla, detenerse. Revisar primero destino y autenticación del rol señalado. Para admin separar las comprobaciones de HBA, catálogo y ACL directas de postgres. Para roles restringidos revisar atributos, permisos, ruta y objetos. Cualquier corrección requiere autorización separada. No borrar residuos ni modificar permisos durante la auditoría.

La cuenta compartida puede acceder a archivos de desarrollo y otras redes fuera del flujo validado. Usar únicamente código y operador de confianza. Mantener bloqueado Prompt 9 hasta validar los resultados y recibir autorización expresa.

## Historial

# Intervención local pendiente · 17 de diciembre de 2026

1. Modelo aprobado para operador y código de confianza. Otros procesos del mismo usuario pueden leer archivos de desarrollo, modificar datos o contactar 5432 y otras redes. No hay aislamiento completo. Se prohíbe usar esos destinos en integración. Detenerse ante entorno contaminado, código desconocido o residuos.
2. El propietario debe ejecutar únicamente la [sección 2](../INTEGRATION_TEST_SETUP.md) con consola privada sin elevar, tres claves distintas y sin compartirlas. Si hay fallo, detenerse y conservar el estado parcial. No repetir initdb.
3. Antes de solicitar autorización 3 revisar identidad, directorio, versión 18, escucha exclusiva 127.0.0.1:55432, UTF8, Spanish_Peru.1252, SCRAM, HBA, propietarios, privilegios, cero tablas y ausencia de lsg_disabled. Verificar los ocho archivos contra src/config/test-schema.cjs, sin ejecutar status anticipadamente. Las pruebas físicas y su limpieza requieren autorización posterior independiente.

## Historial

# Decisión pendiente · 17 de diciembre de 2026

1. Comprobar virtualización en Administrador de tareas, soporte SLAT del procesador y requisitos de [Docker Desktop](https://docs.docker.com/desktop/setup/install/windows-install/). Si se confirman, el propietario puede instalar WSL con wsl --install --no-distribution, reiniciar, actualizar con wsl --update y verificar versión y estado. Instalar Docker Desktop con backend WSL 2 y contenedores Linux. Validar docker version, docker compose version y docker info sin descargar imágenes.
2. Acordar que localhost será interno al conjunto de integración. Si se exige acceso desde Windows, reevaluar antes de implementar. Verificar ausencia de rutas al host y al exterior, sin acceso a 5432, sin privilegios de red, sin directorios privados. El operador de Docker es de confianza. Mantener cuenta dedicada y ACL hasta aprobar y demostrar controles equivalentes.
3. Spanish_Peru.1252 de Windows no es portable. Evaluar es_PE.UTF-8 generado en Debian, comprobar locale -a, UTF8, proveedor, datcollate, datctype y versiones. Probar orden, mayúsculas, ñ, acentos, Unicode compuesto/descompuesto, SKU, slug e identificadores. No asumir equivalencia ni aceptar fallback. Si la equivalencia Windows exacta es obligatoria, conservar entorno Windows aislado. [Locales de PostgreSQL](https://www.postgresql.org/docs/18/locale.html).
4. Aprobar cambios en AGENTS.md y docs/INTEGRATION_TEST_SETUP.md junto al diseño. Añadir pruebas negativas para identidad, privilegios, inventario, secretos, interrupciones y aislamiento. Validar el arranque sin confiar solo en pg_isready. No reutilizar automáticamente la aprobación nativa para recursos Docker. Separar aprovisionamiento, autorización 3 de migraciones y autorización de pruebas con limpieza.

## Historial

# Autorización 2 concedida · Intervención pendiente

El preflight se detuvo por un archivo privado presente en el checkout. **No eliminar, mover ni editar el archivo original.** El propietario debe facilitar una sesión local dedicada no elevada y la ruta de un checkout de confianza sin archivos privados, y confirmar la política de aislamiento de red respecto a 5432 y otros servidores. No enviar credenciales por chat. No se autorizaron cambios de cuentas ni del firewall.

Repetir el preflight completo en ese contexto, incluida la revisión del commit, directorio y permisos exclusivos, puerto, configuración regional y ausencia de secretos heredados. Presentar resultados antes de continuar. Los bloques de la [sección 2](../INTEGRATION_TEST_SETUP.md) son para después de superar el preflight. Si no se dispone de entrada interactiva segura, el propietario deberá introducir las tres contraseñas independientes en la consola local con los prompts de initdb y psql, y confirmar la ejecución sin revelar valores.

Antes de solicitar la autorización 3, verificar en solo lectura la identidad del clúster nuevo, directorio, escucha, versión, esquema, propietario, roles, privilegios efectivos, HBA, UTF8, configuración regional, cero tablas y ausencia de la base de reserva. Comprobar separación de 5432 sin intervenir allí. No conceder permisos de tablas ni ejecutar migraciones en esta etapa.

## Plan anterior · 17 de diciembre de 2026

**Autorización 1 implementada.** Las instrucciones operativas vigentes están en [INTEGRATION_TEST_SETUP.md](../INTEGRATION_TEST_SETUP.md). No usar los comandos del handoff histórico de `5239cb2`. Cambiaron la variable privada de integración, los scripts de CLI, los permisos y el destino autorizado.

## Autorizaciones separadas

1. **Autorización 2, infraestructura.** Crear solo la instancia PostgreSQL 18 en 127.0.0.1:55432, su directorio dedicado, reglas HBA, `lsg_integration_test` y los roles `lsg_it_admin`, `lsg_it_migrator` y `lsg_it_runner`. Confirmar cuenta de Windows, puerto libre, configuración regional, aislamiento de red y secretos independientes. No crear `lsg_disabled`.
2. **Autorización 3, esquema.** Solo tras verificar la nueva instancia, revisar y aplicar las ocho migraciones mediante los scripts protegidos. Sin seeders. Comprobar propietarios, permisos de tabla y columna, índices y FK. Deshabilitar login del migrador al finalizar. No resolver rechazos otorgando privilegios generales.
3. **Autorización 4, ejecución.** Aprobar altas, modificaciones, eliminaciones y eventos sintéticos, confirmaciones y rollbacks de [la suite](../../tests/integration/products.postgres.test.ts), más limpieza selectiva. Registrar resultados por caso y comprobar ausencia de residuos.

## Riesgos para el revisor

- Los controles locales no impiden que una persona ejecute otro programa, cambie el checkout o reutilice manualmente secretos. Exigir aislamiento de proceso, HBA y red. Los scripts no necesitan credenciales de desarrollo.
- Las barreras, la independencia de PID y XID, la propagación de errores y el rollback posterior al INSERT de auditoría requieren verificación física. Confirmar que no se promociona otro identificador automáticamente tras eliminar el principal.
- Un cierre abrupto puede dejar filas y un manifiesto incompleto. No eliminar el manifiesto ni limpiar automáticamente. Seguir la [recuperación](../INTEGRATION_TEST_SETUP.md) y exigir aprobación para cualquier reparación selectiva. No relajar la política de tablas vacías.
- El inventario es específico de las ocho migraciones actuales. Una migración futura requiere revisar manifiesto, controles y permisos antes de habilitarla. No cerrar 4.3.2.4 ni arrancar 4.3.3 hasta contar con evidencia.

[Estado](CURRENT_STATUS.md) · [Resultados](TEST_RESULTS.md)
