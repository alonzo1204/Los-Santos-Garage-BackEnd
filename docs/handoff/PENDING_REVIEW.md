# Prompt 18 · Catálogo internacional · 21 de diciembre de 2026

## Clasificación y equipamiento · 21 de diciembre de 2026

Quedan 77 marcas de motos y una de productos sin país, 2693 modelos sin segmento y 3397 variantes sin transmisión. Revisar Vortex por posible confusión con Vortex Racing. Contrastar las familias editoriales y las 6843 variantes sin información de ABS con fichas por mercado y versión. La omisión de ABS no implica ausencia. No deducir compatibilidad comercial.

[Cobertura SQL](../CATALOG_COVERAGE_REPORT.md). Trabajo local sin commit ni push. Sin cambios de esquema, API, permisos, integración ni producción. Los apartados siguientes son históricos.

## Corrección de catálogo · 21 de diciembre de 2026

Faltan 97 países de marcas de motos, 5 de productos y 5412 segmentos. Quedan 78 cilindradas y 8 cantidades de cilindros sin verificar en variantes de gasolina. Solo 5 variantes tienen dato de ABS. Revisar por separado los posibles alias y las etiquetas de construcción propia. No inferir especificaciones.

[Informe de cobertura](../CATALOG_COVERAGE_REPORT.md) · [Fuentes y criterios](../GLOBAL_MOTORCYCLE_CATALOG.md). Cambios locales sobre aa77240, sin commit ni push. Sin cambios de esquema, rutas, permisos, integración ni producción.


## Verificación de metadatos · 19 de diciembre de 2026

La propuesta deja pendientes 97 marcas de motos y 5 de productos sin país, 5412 modelos sin segmento y 78 variantes de gasolina sin cilindrada. Examinar denominaciones de construcción propia y posibles alias sin fusionarlos automáticamente. La simulación propone actualizar 6339 filas de desarrollo. Falta autorización y validación posterior. En esta revisión no se escribieron datos en PostgreSQL. [Criterios y procedimiento](../GLOBAL_MOTORCYCLE_CATALOG.md). Sin cambios de esquema, rutas, permisos, integración ni producción.

Importación autorizada y confirmada en lsg_development el 19 de diciembre de 2026. Se insertaron 18 178 filas y se preservaron las anteriores, con 1352 coincidencias y cero conflictos. SQL confirmó 335 marcas, 5502 modelos, 5214 generaciones o tipos y 6970 variantes. La nueva planificación dio cero altas y cero conflictos. Pasó el smoke global. Sigue pendiente la regresión física de 31 casos en el checkout aislado. Revisar [controles de salida](../BACKEND_RELEASE_CHECKLIST.md), alias, significado de fechas NL, segmentos y cilindradas ausentes. No inferir compatibilidades ni disponibilidad peruana. Falta Firebase con bucket y ADC autorizados, WhatsApp y staging Railway.

Carga ejecutada desde aa77240. Sin cambios en migraciones, permisos, .env, frontend o producción. Sin commit ni push. [Procedimiento](../GLOBAL_MOTORCYCLE_CATALOG.md).

# Prompt 17 · Backend MVP · 19 de diciembre de 2026

1. Activar [bucket privado](../FIREBASE_STORAGE_SETUP.md) con ADC, permisos mínimos y staging autorizado. Faltan comprobación real de altas, lectura pública condicionada, bajas y manejo de huérfanos. Evitar URLs firmadas permanentes.
2. Revisar la [muestra](../CATALOG_DATA_IMPORT.md) antes de uso comercial. 374 modelos, dos generaciones y cinco variantes totales. No inferir especificaciones peruanas de denominaciones estadounidenses. Reemplazar ilustraciones por fotos autorizadas y validar precios y compatibilidades antes de publicar.
3. [Producción](../PRODUCTION_DEPLOYMENT.md): confirmar dominios, CORS, cookies, proxy, WhatsApp, backups restaurables, secretos y Railway. Probar Angular y revalidar el build actual en infraestructura aislada bajo aprobación independiente. La suite histórica no cubre los nuevos cambios. No repetir permisos del runner, importación ni seeders.
4. Mantener fuera de Git backups, credenciales y manifiestos de filas. Los scripts de recuperación requieren autorización y revisión de dependencias. El directorio de la instancia de integración no se modificó.

---

# 4.3.7 · Final Integration & Security · 19 de diciembre de 2026

Solicitar al operador [Inspect](../INTEGRATION_TEST_SETUP.md) en consola segura y revisar el marcador. Después exigir consentimiento expreso para los dos GRANT de [una sola transacción](../integration/permissions.sql) y para TEST-31. La [verificación SQL](../integration/check.sql) y la [comparación posterior](../integration/snapshot.cjs) aún requieren ejecución real. Ante fallo detenerse y conservar el manifiesto. No repetir una transacción de resultado incierto.

Autorización comercial separada para comprobar roles, registrar y asignar cuatro permisos de Listings. Ver [seguridad](../SECURITY.md). Pendientes de despliegue: Firebase, CORS, WhatsApp, variables y Railway, Angular y smoke tests.

---

# 4.3.6 · Revisión final local · 19 de diciembre de 2026

La [suite física](../../tests/integration/products.postgres.test.ts) mantiene 30 casos preparados. Confirmar en la ventana autorizada que PostgreSQL devuelve items como lista JSON, también en páginas vacías, y verificar monedas, jerarquías, permisos y limpieza. Sigue vigente la [sección 3.1](../INTEGRATION_TEST_SETUP.md) sin nuevas concesiones. Antes del despliegue revisar integración Angular, CORS, WhatsApp, Listings y autorización de Firebase. No se inició 4.3.7.

---

# 4.3.6 · Public Product API · 18 de diciembre de 2026

Solicitar una ventana autorizada para sincronizar el checkout, validar el destino, aplicar la [matriz de la sección 3.1](../INTEGRATION_TEST_SETUP.md) sin ampliaciones nuevas y ejecutar los 30 casos con manifiesto y limpieza selectiva. Revisar consultas, decimales, JSONB, ausencia de residuos y tiempos de búsqueda sobre datos representativos. No acceder a desarrollo.

Antes del despliegue validar [contrato Angular](../FRONTEND_API_CONTRACT.md), CORS, límites detrás del proxy, SKU público y búsqueda OEM/MPN, contacto autorizado, permisos comerciales de Listings y URLs y subida segura de Firebase. La lectura pública no habilita escrituras. 4.3.7 no iniciada.

---

# 4.3.5 · Product Compatibilities · 18 de diciembre de 2026

Solicitar una autorización para sincronizar el checkout revisado, comprobar el destino exclusivo, aplicar la transacción de [sección 3.1](../INTEGRATION_TEST_SETUP.md) y ejecutar los 27 casos con limpieza selectiva y comprobación posterior. Detenerse ante discrepancias o manifiesto activo. Sin permisos aplicados ni acceso al clúster en esta entrega.

Runner propuesto sobre public en lsg_integration_test exclusivamente.

| Tablas | Privilegios efectivos esperados |
|---|---|
| products, product_brands, categories, product_identifiers, product_listings, product_images, product_attributes, product_compatibilities | SELECT, INSERT, UPDATE, DELETE |
| motorcycle_brands, motorcycle_segments, motorcycle_models, motorcycle_generations, motorcycle_variants | SELECT, INSERT, DELETE y UPDATE solo de updated_at para FOR SHARE |
| roles, role_permissions, permissions, users, auth_sessions, audit_logs | SELECT, INSERT, DELETE |
| sequelize_meta | SELECT |

Sin DDL, delegación, TEMP ni TRUNCATE. Revisar que el acceso a updated_at sea aceptable y verificar físicamente el índice de rango, las carreras y la limpieza. La validación positiva pública deberá reevaluar actividad y años. Revisar Firebase y habilitación comercial de Listings por separado. Ver [seguridad](../SECURITY.md).

---

# 4.3.4 · Revisión pendiente · 18 de diciembre de 2026

1. Mantener pendiente la activación del seeder comercial de 4.3.3 y asignación explícita de permisos en el entorno de aplicación. Las imágenes y atributos no necesitan permisos nuevos.
2. Autorizar la actualización revisada del checkout aislado sin perder cambios locales y la [única transacción propuesta en la sección 3.1](../INTEGRATION_TEST_SETUP.md). Otorgaría al runner SELECT, INSERT, UPDATE y DELETE solo en product_listings, product_images y product_attributes. No reactivar al migrador ni repetir inicialización o migraciones. El guard actualizado bloquea la matriz anterior. No ejecutar los bloques históricos.
3. Tras verificar permisos, autorizar la suite protegida con fixtures y limpieza en 127.0.0.1:55432/lsg_integration_test. Exigir 24/24, cero residuos en 19 tablas, historial y permisos intactos, manifiesto archivado. Detenerse ante error o interrupción y seguir la sección 5.
4. Contrato de Firebase limitado a metadatos HTTPS y storagePath relativo. La API pública futura excluirá atributos privados, imágenes inactivas y rutas internas. 4.3.5 requiere autorización independiente.

## Historial · No ejecutar estos procedimientos

# 4.3.3 · Activación y pruebas físicas pendientes

1. Aprobar el registro del [seeder comercial](../../seeders/20261218120000-listing-permissions.js) en el entorno de aplicación y asignar únicamente los permisos requeridos a cada rol. Sin ejecución en esta entrega. El clúster de pruebas no requiere seeders.
2. Para PostgreSQL, aprobar sincronizar la revisión funcional del clon conservando sus cambios. Actualmente el runner solo lee id de product_listings. La nueva comprobación de desactivación también lee product_id y status. Para la suite comercial completa se necesitarían SELECT, INSERT, UPDATE y DELETE exclusivamente sobre product_listings, sin DDL ni permisos globales. No aplicar permisos aisladamente. Coordinar el cambio exacto con la lista editable de src/config/test-schema.cjs, el inventario y limpieza de tests/integration/fixtures.ts (eliminar listings propios antes de productos), los permisos sintéticos y la guía de integración. No cambiar los ocho historiales ni usar el migrador.
3. Casos físicos preparados como plan, no ejecutados. En sesiones independientes competir por crear dos listings de un producto (un 201, un 409, un registro y un evento). Competir PUBLISH con desactivación (nunca publicación activa sobre producto inactivo). Forzar fallo después de insertar la auditoría al editar precio y publicar (sin cambio de importe, estado, fecha ni evento). Repetir publicación y restauración verificando idempotencia. Comprobar precio máximo y céntimos, búsqueda SKU, inventario vacío, manifiesto archivado e historial y permisos sin cambios.
4. Siguiente fase 4.3.4 pendiente de autorización. Mantener el alcance de imágenes y atributos separado. No ejecutar los procedimientos históricos siguientes para esta nueva revisión.

## Historial · No ejecutar procedimientos previos

# Prompt 10 + 11 · Ejecución autorizada · 18 de diciembre de 2026

Usar una ventana exclusiva, Windows PowerShell 5.1 sin elevar, sin perfil ni transcripción. Copiar este único bloque completo. Introducir solo la clave del runner en el prompt privado. Confirmar 17 passed sin omisiones además de PASS_PREFLIGHT y PASS_CLEAN PASS_HISTORY PASS_SCHEMA_ACL. Comparación de metadatos y permisos visibles al runner. Si hay error, detenerse, conservar el manifiesto y seguir la [sección 5](../INTEGRATION_TEST_SETUP.md). No reenviar secretos ni volcar variables o registros. No repetir preparación ni migraciones.

```powershell
& {
$ErrorActionPreference='Stop'
Set-Location (Join-Path $env:LOCALAPPDATA 'LSG-Integration-Tests')
if (([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { throw 'Use a non-elevated console' }
if ([Environment]::GetEnvironmentVariables().Keys | Where-Object { $_ -match '^(DB_|PG|NODE_ENV|NODE_OPTIONS|NODE_PATH|LOG_LEVEL|LSG_|JWT|DATABASE_URL|AWS_|.*SECRET|.*TOKEN|.*PASSWORD)' }) { throw 'Use a clean console' }
if ((Test-Path "$env:APPDATA\postgresql\pgpass.conf") -or (Get-ChildItem -File -Force -Recurse | Where-Object Name -match '^(\.env(?!\.example$)($|\.)|\.npmrc$|pgpass.conf$|\.pgpass$|\.pg_service.conf$)')) { throw 'Private configuration' }
$head=git rev-parse HEAD
if ($LASTEXITCODE -or $head -ne '8dad4c83e81cd36fa4390132c6df80c418c52077') { throw 'Review revision' }
$changes=git status --porcelain --untracked-files=all
if ($LASTEXITCODE -or ($changes | Where-Object { $_ -notmatch '^ M (AGENTS\.md|docs/INTEGRATION_TEST_SETUP\.md)$' })) { throw 'Review changes' }
function Confirm-LsgInstance {
  if (Test-Path '.lsg-runs\active.jsonl') { throw 'STOP active manifest. See section 5.' }
  $data=Join-Path $env:LOCALAPPDATA 'LSG-Integration-PG18'
  $p=Get-Content "$data\postmaster.pid"
  $l=@(Get-NetTCPConnection -State Listen | Where-Object LocalPort -eq 55432)
  if ($l.Count -ne 1 -or $l[0].LocalAddress -ne '127.0.0.1' -or $l[0].OwningProcess -ne [int]$p[0] -or $p[1].Replace('/','\') -ne $data -or $p[7].Trim() -ne 'ready') { throw 'STOP server' }
  $proc=Get-Process -Id $l[0].OwningProcess
  if ($proc.Path -ne 'C:\Program Files\PostgreSQL\18\bin\postgres.exe' -or $proc.FileVersion -ne '18.4') { throw 'STOP binary' }
}
function Get-LsgArchive {
  if (Test-Path .lsg-runs) { Get-ChildItem .lsg-runs -File -Filter '*.jsonl' | Select-Object -ExpandProperty Name }
}
$check=@'
const env=process.env, policy=require('./src/config/test-target.cjs'), t=policy.target;
const cfg={host:t.host,port:t.port,database:t.database,username:t.runner,password:env.LSG_IT_PASSWORD};
const hooks=policy.testHooks(env,'runner');
async function audit(){
  hooks.beforeConnect(cfg);
  const c=new (require('pg').Client)({...cfg,user:t.runner,ssl:false,connectionTimeoutMillis:5000});
  await c.connect();
  try {
    await c.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    await hooks.afterConnect(c);
    const q=async sql=>(await c.query(sql)).rows;
    const [v]=await q("SELECT current_setting('server_version_num')='180004' AND NOT EXISTS (SELECT FROM pg_database WHERE datname='lsg_disabled') AND EXISTS (SELECT FROM pg_roles WHERE rolname='lsg_it_migrator' AND NOT rolcanlogin) AS ok");
    if(!v.ok) throw Error();
    const tables=await q("SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename<>'sequelize_meta' ORDER BY 1");
    if(tables.length!==19) throw Error();
    for(const {tablename:n} of tables){
      if(!/^[a-z_]+$/.test(n)) throw Error();
      const key=n==='role_permissions'?'role_id':'id';
      if((await q('SELECT 1 FROM (SELECT '+key+' FROM public.'+n+' LIMIT 1) z')).length) throw Error();
    }
    const state=[];
    for(const sql of [
      "SELECT name FROM public.sequelize_meta ORDER BY name",
      "SELECT relname,relkind,relowner,relacl FROM pg_class WHERE relnamespace='public'::regnamespace ORDER BY 1",
      "SELECT attrelid,attname,atttypid,atttypmod,attnotnull,attacl FROM pg_attribute JOIN pg_class ON attrelid=pg_class.oid WHERE relnamespace='public'::regnamespace AND attnum>0 ORDER BY attrelid,attnum",
      "SELECT conname,conrelid,convalidated,pg_get_constraintdef(oid) FROM pg_constraint WHERE connamespace='public'::regnamespace ORDER BY conrelid,conname",
      "SELECT indexdef FROM pg_indexes WHERE schemaname='public' ORDER BY indexname",
      "SELECT table_name,column_name,privilege_type,is_grantable FROM information_schema.column_privileges WHERE table_schema='public' AND grantee=current_user ORDER BY 1,2,3,4",
      "SELECT table_name,privilege_type,is_grantable FROM information_schema.table_privileges WHERE table_schema='public' AND grantee=current_user ORDER BY 1,2,3"
    ]) state.push(await q(sql));
    await c.query('ROLLBACK');
    console.log(require('crypto').createHash('sha256').update(JSON.stringify(state)).digest('hex'));
  } finally { await c.end(); }
}
audit().catch(e=>{console.error('STOP read-only check',/^[A-Z0-9]{5}$/.test(e.code)?e.code:'guard');process.exitCode=1});
'@
function Get-LsgState {
  Confirm-LsgInstance
  $state=$check | node
  if ($LASTEXITCODE -or $state -notmatch '^[0-9a-f]{64}$') { throw 'STOP physical validation' }
  return $state
}
Confirm-LsgInstance
$old=@(Get-LsgArchive)
try {
  $env:NODE_ENV='test'
  $env:DB_HOST='127.0.0.1'
  $env:DB_PORT='55432'
  $env:DB_NAME='lsg_disabled'
  $env:DB_TEST_NAME='lsg_integration_test'
  $env:DB_SSL='false'
  $env:LOG_LEVEL='silent'
  $env:DB_USER='lsg_it_runner'
  $env:LSG_IT_PASSWORD=[Net.NetworkCredential]::new('',(Read-Host 'Runner' -AsSecureString)).Password
  $bytes=New-Object byte[] 64
  $rng=[Security.Cryptography.RandomNumberGenerator]::Create()
  try { $rng.GetBytes($bytes); $env:JWT_SECRET=[Convert]::ToBase64String($bytes) }
  finally { $rng.Dispose(); [Array]::Clear($bytes,0,$bytes.Length) }
  $env:LSG_ALLOW_TEST_DB='lsg_integration_test'
  $before=Get-LsgState
  Write-Host 'PASS_PREFLIGHT'
  npm.cmd run test:postgres
  $code=$LASTEXITCODE
  Confirm-LsgInstance
  if ($code -ne 0) { throw 'STOP test failure. No retry.' }
  $new=@(Get-LsgArchive | Where-Object { $_ -notin $old })
  if ($new.Count -ne 1 -or (Get-Content (Join-Path .lsg-runs $new[0]) -Tail 1 | ConvertFrom-Json).event -ne 'clean') { throw 'STOP journal' }
  $after=Get-LsgState
  if ($before -cne $after) { throw 'STOP schema, history or ACL changed' }
  Write-Host 'PASS_CLEAN PASS_HISTORY PASS_SCHEMA_ACL'
} finally {
  foreach ($k in 'LSG_IT_PASSWORD','JWT_SECRET','LSG_ALLOW_TEST_DB','DB_USER','NODE_ENV','DB_HOST','DB_PORT','DB_NAME','DB_TEST_NAME','DB_SSL','LOG_LEVEL') {
    [Environment]::SetEnvironmentVariable($k,$null,'Process')
  }
}
}
```

## Historial · No ejecutar instrucciones anteriores

# Prompt 9.1 · Único procedimiento vigente · 18 de diciembre de 2026

Usar Windows PowerShell 5.1 local sin elevar ni transcripción, con powershell.exe -NoProfile. No ejecutar los bloques históricos, migrate ni status. Copiar el bloque completo como unidad. Introducir cada contraseña únicamente en la consola privada de psql. Mantener una ventana exclusiva sin actividad paralela.

1. La primera sesión de administrador usa solo lectura. Exigir PASS_SCHEMA, los ocho nombres y revisar las 28 expresiones y los siete índices contra la referencia debajo. El control automático comprueba nombres y tablas de CHECK, no equivalencia semántica. Si hay dudas pulsar Enter y enviar solo los metadatos para revisión. Sin PASS_SCHEMA no continuar.
2. Solo si se aprueba la comparación escribir APLICAR. Volver a autenticar al administrador. Se bloquean las 20 tablas sin espera, se comprueban otra vez el esquema y la coincidencia de definiciones, y se verifican privilegios dentro de la transacción. Un fallo SQL anterior al COMMIT aborta la transacción al cerrarse la conexión. Ante error, desconexión o resultado incierto detenerse y comprobar el estado antes de reintentar.
3. Tras COMMIT OK introducir la clave del runner. Exigir PASS_RUNNER y PASS_ACL. Si falla, los permisos pueden estar confirmados. No repetir la transacción. Comunicar los marcadores y la revisión de CHECK e índices sin contraseñas, rutas ni capturas sensibles. No ejecutar pruebas.

```powershell
& {
$ErrorActionPreference = 'Stop'
$bin = 'C:\Program Files\PostgreSQL\18\bin'
$data = Join-Path $env:LOCALAPPDATA 'LSG-Integration-PG18'
Set-Location (Join-Path $env:LOCALAPPDATA 'LSG-Integration-Tests')
if (([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { throw 'Use a non-elevated console' }
if ([Environment]::GetEnvironmentVariables().Keys | Where-Object { $_ -match '^(PG|DB_|DATABASE_URL|LSG_|NODE_OPTIONS|NODE_PATH)' }) { throw 'Use a clean session' }
if (Test-Path "$env:APPDATA\postgresql\pgpass.conf") { throw 'Unexpected pgpass' }
if ((Test-Path .lsg-runs) -and (Get-ChildItem .lsg-runs -Force)) { throw 'Review journal' }
function Invoke-LsgReview([string]$role,[string]$sql) {
  $l = @(Get-NetTCPConnection -State Listen | Where-Object LocalPort -eq 55432)
  $p = Get-Content -LiteralPath "$data\postmaster.pid"
  if ($l.Count -ne 1 -or $l[0].LocalAddress -ne '127.0.0.1' -or $p[0] -ne $l[0].OwningProcess -or
      $p[1].Replace('/','\') -ne $data -or $p[7].Trim() -ne 'ready' -or
      (Get-Process -Id $l[0].OwningProcess).Path -ne "$bin\postgres.exe") { throw 'Unexpected server' }
  Write-Host "Autenticar $role"
  $out = & "$bin\psql.exe" -X -W -q -A -t -v ON_ERROR_STOP=1 -h 127.0.0.1 -p 55432 -U $role -d lsg_integration_test -c $sql
  if ($LASTEXITCODE -ne 0) { throw 'STOP. Check state before any retry.' }
  $out
}
$schema = @'
WITH spec(t,nn,opt) AS (VALUES
 ('roles','id name code is_active created_at updated_at','description'),
 ('users','id role_id first_name last_name email password_hash is_active created_at updated_at','phone last_login_at'),
 ('permissions','id code name module created_at updated_at','description'),
 ('role_permissions','role_id permission_id created_at updated_at',''),
 ('auth_sessions','id user_id token_hash expires_at created_at updated_at','ip_address user_agent revoked_at last_used_at'),
 ('audit_logs','id action created_at','user_id entity entity_id metadata ip_address user_agent'),
 ('motorcycle_brands','id name slug is_featured sort_order is_active created_at updated_at','country_code logo_url website_url description'),
 ('motorcycle_segments','id name slug is_active created_at updated_at','description'),
 ('motorcycle_models','id brand_id name slug is_active created_at updated_at','segment_id description image_url'),
 ('motorcycle_generations','id model_id name slug year_from is_active created_at updated_at','manufacturer_code year_to description image_url'),
 ('motorcycle_variants','id generation_id name slug fuel_type market year_from specifications is_active created_at updated_at','manufacturer_code engine_code displacement_cc cylinder_count transmission_type has_abs year_to description image_url'),
 ('product_brands','id name slug is_active created_at updated_at','country_code logo_url website_url description'),
 ('categories','id name slug sort_order is_active created_at updated_at','parent_id description image_url'),
 ('products','id category_id sku name slug product_type compatibility_type condition unit_of_measure is_active created_at updated_at','brand_id description internal_notes weight_grams length_mm width_mm height_mm'),
 ('product_identifiers','id product_id identifier_type value normalized_value is_primary created_at updated_at','manufacturer'),
 ('product_listings','id product_id title currency price_on_request availability status is_featured sort_order created_at updated_at','short_description description regular_price sale_price seo_title seo_description published_at'),
 ('product_images','id product_id url is_primary sort_order is_active created_at updated_at','storage_path alt_text'),
 ('product_compatibilities','id product_id variant_id year_from fitment_type verification_status is_active created_at updated_at','year_to source_reference notes verified_at'),
 ('product_attributes','id product_id attribute_key label value sort_order is_public created_at updated_at','unit'),('sequelize_meta','name','')),
cols AS (SELECT t,unnest(string_to_array(nn,' ')) col,true req FROM spec UNION ALL SELECT t,unnest(string_to_array(opt,' ')),false FROM spec),
actual AS (SELECT c.relname::text t,a.attname::text col,a.attnotnull req FROM pg_class c JOIN pg_attribute a ON c.oid=a.attrelid
 WHERE c.relnamespace='public'::regnamespace AND c.relkind='r' AND a.attnum>0 AND NOT a.attisdropped),
keys AS (SELECT c.*,r.relname::text t, array_to_string(ARRAY(SELECT a.attname FROM unnest(c.conkey) WITH ORDINALITY k(num,pos)
 JOIN pg_attribute a ON a.attrelid=c.conrelid AND a.attnum=k.num ORDER BY k.pos),',') fields
 FROM pg_constraint c JOIN pg_class r ON r.oid=c.conrelid WHERE r.relnamespace='public'::regnamespace),
ix AS (SELECT t.relname tab,x.relname idx,i.indisunique,
 regexp_replace(array_to_string(ARRAY(SELECT pg_get_indexdef(i.indexrelid,k,true) FROM generate_series(1,i.indnkeyatts::int) k ORDER BY k),','),'::text|[()[:space:]]','','g') fields,
 regexp_replace(coalesce(pg_get_expr(i.indpred,i.indrelid),''),'[()[:space:]]','','g') pred
 FROM pg_index i JOIN pg_class t ON t.oid=i.indrelid JOIN pg_class x ON x.oid=i.indexrelid WHERE t.relnamespace='public'::regnamespace),
checks AS (SELECT
 (current_database()='lsg_integration_test' AND current_user=session_user
 AND inet_server_addr()=inet '127.0.0.1' AND inet_server_port()=55432
 AND current_setting('server_version_num')='180004'
 AND NOT EXISTS (SELECT FROM pg_database WHERE datname='lsg_disabled')
 AND EXISTS (SELECT FROM pg_database WHERE datname=current_database() AND pg_get_userbyid(datdba)='lsg_it_admin'
 AND datcollate='Spanish_Peru.1252' AND datctype='Spanish_Peru.1252' AND datlocprovider='c' AND pg_encoding_to_char(encoding)='UTF8') AND current_user='lsg_it_admin' AND current_setting('listen_addresses')='127.0.0.1'
 AND NOT EXISTS (SELECT FROM pg_stat_activity WHERE usename='lsg_it_migrator')
 AND NOT EXISTS (SELECT FROM pg_namespace WHERE has_schema_privilege('lsg_it_runner',oid,'CREATE'))
 AND NOT EXISTS (SELECT FROM pg_auth_members WHERE member IN ('lsg_it_runner'::regrole,'lsg_it_migrator'::regrole))
 AND lower(replace(current_setting('data_directory'),chr(92),'/'))=lower('__DATA__')) destination,
 (SELECT count(*)=20 AND bool_and(n.nspname='public' AND c.relkind='r' AND NOT c.relrowsecurity AND pg_get_userbyid(c.relowner)='lsg_it_migrator'
 AND c.relname::text IN (SELECT t FROM spec)) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname !~ '^pg_' AND n.nspname<>'information_schema' AND c.relkind IN ('r','p','m','v','S','f')) inventory,
 (SELECT array_agg(name::text ORDER BY name)=ARRAY['20261125160506-create-roles.js','20261125160910-create-users.js','20261126155013-create-permissions.js','20261126155025-create-role-permissions.js','20261126155029-create-auth-sessions.js','20261126155034-create-audit-logs.js','20261126200734-create-motorcycle-catalog.js','20261127121444-create-product-management.js']::text[] FROM public.sequelize_meta) history,
 NOT EXISTS (SELECT FROM cols FULL JOIN actual USING(t,col,req) WHERE cols.t IS NULL OR actual.t IS NULL) columns_nn,
 (SELECT count(*)=20 AND bool_and(fields=CASE t WHEN 'role_permissions' THEN 'role_id,permission_id' WHEN 'sequelize_meta' THEN 'name' ELSE 'id' END) FROM keys WHERE contype='p') pk,
 (SELECT count(*)=18 AND count(DISTINCT (t,fields))=18 AND bool_and((t||':'||fields||':'||p.relname||':'||k.confupdtype::text||':'||k.confdeltype::text)=ANY(ARRAY['users:role_id:roles:c:r','role_permissions:role_id:roles:c:c','role_permissions:permission_id:permissions:c:c','auth_sessions:user_id:users:a:c','audit_logs:user_id:users:a:n','motorcycle_models:brand_id:motorcycle_brands:c:r','motorcycle_models:segment_id:motorcycle_segments:c:r','motorcycle_generations:model_id:motorcycle_models:c:r','motorcycle_variants:generation_id:motorcycle_generations:c:r','categories:parent_id:categories:c:r','products:brand_id:product_brands:c:r','products:category_id:categories:c:r','product_identifiers:product_id:products:c:c','product_listings:product_id:products:c:r','product_images:product_id:products:c:c','product_compatibilities:product_id:products:c:c','product_compatibilities:variant_id:motorcycle_variants:c:r','product_attributes:product_id:products:c:c']::text[])
 AND p.relnamespace='public'::regnamespace AND cardinality(k.confkey)=1 AND a.attname='id') FROM keys k JOIN pg_class p ON p.oid=k.confrelid
 JOIN pg_attribute a ON a.attrelid=p.oid AND a.attnum=k.confkey[1] WHERE contype='f') fk,
 (SELECT count(*)=16 AND count(DISTINCT(t,fields))=16 AND bool_and((t||':'||fields)=ANY(ARRAY['roles:code','users:email','permissions:code','auth_sessions:token_hash','motorcycle_brands:slug','motorcycle_segments:slug','product_brands:slug','categories:slug','products:sku','products:slug','product_listings:product_id','motorcycle_models:brand_id,slug','motorcycle_generations:model_id,slug','motorcycle_variants:generation_id,slug,market','product_identifiers:product_id,identifier_type,normalized_value','product_attributes:product_id,attribute_key']::text[])) FROM keys WHERE contype='u' AND t<>'sequelize_meta') unique_keys,
 (SELECT count(*)=28 AND count(DISTINCT conname)=28 AND bool_and((t||':'||conname)=ANY(ARRAY['users:chk_users_email_lowercase','motorcycle_generations:chk_generation_years','motorcycle_variants:chk_variant_years','motorcycle_variants:chk_variant_displacement','motorcycle_variants:chk_variant_cylinders','motorcycle_variants:chk_variant_fuel','motorcycle_brands:chk_brand_sort_order','categories:chk_category_parent','categories:chk_category_sort_order','products:chk_product_type','products:chk_product_compatibility_type','products:chk_product_condition','products:chk_product_unit','products:chk_product_dimensions','product_identifiers:chk_identifier_type','product_listings:chk_listing_currency','product_listings:chk_listing_prices','product_listings:chk_listing_price_on_request','product_listings:chk_listing_status','product_listings:chk_listing_publish','product_listings:chk_listing_availability','product_listings:chk_listing_sort_order','product_images:chk_image_sort_order','product_compatibilities:chk_compatibility_years','product_compatibilities:chk_fitment_type','product_compatibilities:chk_verification_status','product_compatibilities:chk_compatibility_verified','product_attributes:chk_attribute_sort_order']::text[])) FROM keys WHERE contype='c') check_names,
 NOT EXISTS (SELECT FROM keys WHERE NOT convalidated OR NOT conenforced) enforced,
 NOT EXISTS (SELECT FROM pg_index i JOIN pg_class t ON t.oid=i.indrelid WHERE t.relnamespace='public'::regnamespace AND NOT (indisvalid AND indisready AND indislive)) valid_indexes,
 (SELECT count(*)=5 FROM ix WHERE indisunique AND (tab::text,idx::text,fields,pred) IN
 (('products','products_sku_key','sku',''),('products','products_slug_key','slug',''),('products','uq_products_sku_ci','uppersku',''),
 ('product_identifiers','uq_product_identifier','product_id,identifier_type,normalized_value',''),
 ('product_identifiers','uq_product_primary_identifier','product_id,identifier_type','is_primary=true'))) critical,
 (NOT EXISTS (SELECT FROM public.roles) AND
 NOT EXISTS (SELECT FROM public.users) AND
 NOT EXISTS (SELECT FROM public.permissions) AND
 NOT EXISTS (SELECT FROM public.role_permissions) AND
 NOT EXISTS (SELECT FROM public.auth_sessions) AND
 NOT EXISTS (SELECT FROM public.audit_logs) AND
 NOT EXISTS (SELECT FROM public.motorcycle_brands) AND
 NOT EXISTS (SELECT FROM public.motorcycle_segments) AND
 NOT EXISTS (SELECT FROM public.motorcycle_models) AND
 NOT EXISTS (SELECT FROM public.motorcycle_generations) AND
 NOT EXISTS (SELECT FROM public.motorcycle_variants) AND
 NOT EXISTS (SELECT FROM public.product_brands) AND
 NOT EXISTS (SELECT FROM public.categories) AND
 NOT EXISTS (SELECT FROM public.products) AND
 NOT EXISTS (SELECT FROM public.product_identifiers) AND
 NOT EXISTS (SELECT FROM public.product_listings) AND
 NOT EXISTS (SELECT FROM public.product_images) AND
 NOT EXISTS (SELECT FROM public.product_compatibilities) AND
 NOT EXISTS (SELECT FROM public.product_attributes)) empty_tables)
SELECT CASE WHEN destination IS TRUE AND inventory IS TRUE AND history IS TRUE AND columns_nn IS TRUE AND pk IS TRUE AND fk IS TRUE AND unique_keys IS TRUE AND check_names IS TRUE AND enforced IS TRUE AND valid_indexes IS TRUE AND critical IS TRUE AND empty_tables IS TRUE
 THEN 'PASS_SCHEMA' ELSE row_to_json(checks)::text END FROM checks;
'@
$schema = $schema.Replace('__DATA__',$data.Replace('\','/').Replace("'","''"))
$acl = @'
WITH policy AS (SELECT c.oid, c.relname,
 c.relname IN ('roles','permissions','users','role_permissions','audit_logs','auth_sessions','products','product_identifiers','product_brands','categories') AS fixture,
 c.relname IN ('products','product_identifiers','product_brands','categories') AS editable
 FROM pg_class c WHERE c.relnamespace='public'::regnamespace AND c.relkind='r'),
rights AS (SELECT p.*,fixture OR relname='sequelize_meta' AS fullread FROM policy p),
matrix AS (SELECT r.relname,
 has_table_privilege('lsg_it_runner',r.oid,'SELECT')=fullread
 AND has_table_privilege('lsg_it_runner',r.oid,'INSERT')=fixture
 AND has_table_privilege('lsg_it_runner',r.oid,'DELETE')=fixture
 AND has_table_privilege('lsg_it_runner',r.oid,'UPDATE')=editable
 AND NOT has_table_privilege('lsg_it_runner',r.oid,'TRUNCATE,REFERENCES,TRIGGER,MAINTAIN')
 AND NOT has_table_privilege('lsg_it_runner',r.oid,'SELECT WITH GRANT OPTION,INSERT WITH GRANT OPTION,DELETE WITH GRANT OPTION,UPDATE WITH GRANT OPTION')
 AND (SELECT bool_and(has_column_privilege('lsg_it_runner',r.oid,a.attnum,'SELECT')=(fullread OR a.attname='id')
 AND has_column_privilege('lsg_it_runner',r.oid,a.attnum,'INSERT')=fixture
 AND has_column_privilege('lsg_it_runner',r.oid,a.attnum,'UPDATE')=editable
 AND NOT has_column_privilege('lsg_it_runner',r.oid,a.attnum,'REFERENCES,SELECT WITH GRANT OPTION,INSERT WITH GRANT OPTION,UPDATE WITH GRANT OPTION'))
 FROM pg_attribute a WHERE a.attrelid=r.oid AND a.attnum>0 AND NOT a.attisdropped) AS ok FROM rights r)
SELECT CASE WHEN (SELECT count(*)=20 AND count(*) FILTER (WHERE ok)=20 FROM matrix)
 AND (SELECT count(*)=3 AND count(*) FILTER (WHERE rolcanlogin=(rolname<>'lsg_it_migrator')
 AND CASE WHEN rolname='lsg_it_admin' THEN rolsuper ELSE
 NOT (rolsuper OR rolcreatedb OR rolcreaterole OR rolinherit OR rolreplication OR rolbypassrls)
 AND has_database_privilege(oid,current_database(),'CONNECT')
 AND NOT has_database_privilege(oid,current_database(),'CREATE,TEMP')
 AND has_schema_privilege(oid,'public','USAGE')
 AND has_schema_privilege(oid,'public','CREATE')=(rolname='lsg_it_migrator') END)=3
 FROM pg_roles WHERE rolname IN ('lsg_it_admin','lsg_it_migrator','lsg_it_runner'))
 AND NOT EXISTS (SELECT FROM pg_namespace WHERE has_schema_privilege('lsg_it_runner',oid,'CREATE'))
 AND NOT EXISTS (SELECT FROM pg_auth_members m JOIN pg_roles u ON u.oid=m.member WHERE u.rolname IN ('lsg_it_runner','lsg_it_migrator','lsg_it_admin'))
 AND NOT EXISTS (SELECT FROM pg_class c WHERE c.relowner='lsg_it_runner'::regrole)
 AND NOT EXISTS (SELECT FROM pg_stat_activity WHERE usename='lsg_it_migrator')
 THEN 'PASS_ACL' ELSE 'STOP_ACL' END;
'@
$details = @'
SELECT name FROM public.sequelize_meta ORDER BY name;
SELECT conrelid::regclass,conname,pg_get_constraintdef(oid) FROM pg_constraint
WHERE connamespace='public'::regnamespace AND contype='c' ORDER BY conname;
SELECT indexname,indexdef FROM pg_indexes WHERE schemaname='public' AND indexname IN
 ('uq_products_sku_ci','products_sku_key','products_slug_key','uq_product_identifier','uq_product_primary_identifier','uq_product_primary_image','uq_product_fitment') ORDER BY indexname;
'@
$fingerprint = "SELECT md5(string_agg(def,'|' ORDER BY def)) FROM (
 SELECT conname::text||':'||pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE connamespace='public'::regnamespace
 UNION ALL SELECT indexdef FROM pg_indexes WHERE schemaname='public') snapshot"
$report = @(Invoke-LsgReview 'lsg_it_admin' "BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY; SET LOCAL search_path=pg_catalog,public; $schema $fingerprint; $details ROLLBACK;")
$report | Select-Object -First 1 | Write-Host
$report | Select-Object -Skip 2 | ForEach-Object { Write-Host $_ }
if ($report[0] -cne 'PASS_SCHEMA' -or $report[1] -cnotmatch '^[a-f0-9]{32}$') { throw 'STOP schema' }
$choice = Read-Host 'Enter para detenerse. Solo tras comparar CHECK e indices, escribir APLICAR'
if ($choice -cne 'APLICAR') { return }
$grants = @'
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
'@
$guard = "SELECT 1 / CASE WHEN result='PASS_SCHEMA' THEN 1 ELSE 0 END FROM (" + $schema.TrimEnd().TrimEnd(';') + ") AS s(result);"
$verify = "SELECT 1 / CASE WHEN result='PASS_ACL' THEN 1 ELSE 0 END FROM (" + $acl.TrimEnd().TrimEnd(';') + ") AS a(result);"
$lock = 'LOCK TABLE public.roles,public.users,public.permissions,public.role_permissions,public.auth_sessions,public.audit_logs,public.motorcycle_brands,public.motorcycle_segments,public.motorcycle_models,public.motorcycle_generations,public.motorcycle_variants,public.product_brands,public.categories,public.products,public.product_identifiers,public.product_listings,public.product_images,public.product_compatibilities,public.product_attributes,public.sequelize_meta IN SHARE MODE NOWAIT;'
$tx = "BEGIN; SET LOCAL search_path=pg_catalog,public; SET LOCAL lock_timeout='5s'; $lock $guard $grants $verify COMMIT;"
$done = @(Invoke-LsgReview 'lsg_it_admin' $tx)
if (($done -join ',') -cne '1,1') { throw 'STOP. Verify transaction state.' }
Write-Host 'COMMIT OK. No repetir la transaccion.'
$runner = @'
BEGIN READ ONLY;
SELECT CASE WHEN current_database()='lsg_integration_test' AND current_user=session_user
 AND inet_server_addr()=inet '127.0.0.1' AND inet_server_port()=55432
 AND current_setting('server_version_num')='180004'
 AND NOT EXISTS (SELECT FROM pg_database WHERE datname='lsg_disabled')
 AND EXISTS (SELECT FROM pg_database WHERE datname=current_database() AND pg_get_userbyid(datdba)='lsg_it_admin'
 AND datcollate='Spanish_Peru.1252' AND datctype='Spanish_Peru.1252' AND datlocprovider='c' AND pg_encoding_to_char(encoding)='UTF8')
 AND current_user='lsg_it_runner' AND current_schema()='public' AND current_schemas(false)=ARRAY['public']::name[]
 AND current_setting('search_path')='public' AND (SELECT count(*) FROM public.sequelize_meta)=8
 THEN 'PASS_RUNNER' ELSE 'STOP_RUNNER' END;
'@
$final = @(Invoke-LsgReview 'lsg_it_runner' "$runner $acl ROLLBACK;")
if (($final -join ',') -cne 'PASS_RUNNER,PASS_ACL') { throw 'STOP. Grants committed. Review runner.' }
$final
}
```

### Referencia para revisar antes de APLICAR

Comparar por nombre y significado. PostgreSQL puede expandir BETWEEN o IN, agregar conversiones de tipo y paréntesis. Ante cualquier diferencia semántica parar. Los cinco índices de test-schema.cjs deben ser únicos y válidos con SKU, slug, UPPER(sku), la terna de identificador y el par producto/tipo filtrado por is_primary. Verificar también uq_product_primary_image en product_images(product_id) con is_primary e is_active verdaderos y uq_product_fitment en product_compatibilities(product_id, variant_id, year_from, COALESCE(year_to,9999)).

```text
chk_attribute_sort_order (sort_order >= 0)
chk_brand_sort_order (sort_order >= 0)
chk_category_parent (parent_id IS NULL OR parent_id <> id)
chk_category_sort_order (sort_order >= 0)
chk_compatibility_verified ( verification_status <> 'VERIFIED' OR verified_at IS NOT NULL )
chk_compatibility_years ( year_from BETWEEN 1885 AND 2100 AND ( year_to IS NULL OR year_to BETWEEN year_from AND 2100 ) )
chk_fitment_type ( fitment_type IN ( 'DIRECT', 'REQUIRES_MODIFICATION' ) )
chk_generation_years ( year_from BETWEEN 1885 AND 2100 AND ( year_to IS NULL OR year_to BETWEEN year_from AND 2100 ) )
chk_identifier_type ( identifier_type IN ( 'OEM', 'MPN', 'EAN', 'UPC', 'BARCODE', 'ALTERNATIVE' ) )
chk_image_sort_order (sort_order >= 0)
chk_listing_availability ( availability IN ( 'IN_STOCK', 'LOW_STOCK', 'OUT_OF_STOCK', 'ON_REQUEST', 'PREORDER' ) )
chk_listing_currency (currency IN ('PEN', 'USD'))
chk_listing_price_on_request ( NOT price_on_request OR ( regular_price IS NULL AND sale_price IS NULL ) )
chk_listing_prices ( (regular_price IS NULL OR regular_price > 0) AND ( sale_price IS NULL OR ( regular_price IS NOT NULL AND sale_price > 0 AND sale_price < regular_price ) ) )
chk_listing_publish ( status <> 'PUBLISHED' OR ( published_at IS NOT NULL AND ( price_on_request = true OR regular_price IS NOT NULL ) ) )
chk_listing_sort_order (sort_order >= 0)
chk_listing_status ( status IN ( 'DRAFT', 'PUBLISHED', 'ARCHIVED' ) )
chk_product_compatibility_type ( compatibility_type IN ( 'UNIVERSAL', 'SPECIFIC', 'UNVERIFIED' ) )
chk_product_condition ( condition IN ( 'NEW', 'USED', 'REFURBISHED' ) )
chk_product_dimensions ( (weight_grams IS NULL OR weight_grams > 0) AND (length_mm IS NULL OR length_mm > 0) AND (width_mm IS NULL OR width_mm > 0) AND (height_mm IS NULL OR height_mm > 0) )
chk_product_type ( product_type IN ( 'PART', 'CONSUMABLE', 'ACCESSORY', 'TOOL' ) )
chk_product_unit ( unit_of_measure IN ( 'UNIT', 'PAIR', 'SET', 'KIT', 'LITER', 'METER', 'KILOGRAM' ) )
chk_users_email_lowercase (email = LOWER(email))
chk_variant_cylinders ( cylinder_count IS NULL OR cylinder_count BETWEEN 1 AND 16 )
chk_variant_displacement ( displacement_cc IS NULL OR displacement_cc > 0 )
chk_variant_fuel ( fuel_type IN ( 'GASOLINE', 'ELECTRIC', 'HYBRID', 'DIESEL', 'OTHER' ) )
chk_variant_years ( year_from BETWEEN 1885 AND 2100 AND ( year_to IS NULL OR year_to BETWEEN year_from AND 2100 ) )
chk_verification_status ( verification_status IN ( 'PENDING', 'VERIFIED', 'REJECTED' ) )
```

**Matriz esperada, pendiente de verificación.** Administrador con LOGIN y superusuario del clúster. Migrador propietario de tablas, NOLOGIN, sin sesiones activas. Runner con LOGIN y USAGE, sin membresías, elevación, CREATE, TEMP, TRUNCATE ni delegación. Solo SELECT en sequelize_meta, SELECT(id) en nueve tablas de referencia, SELECT/INSERT/DELETE en seis tablas de fixtures y esas tres operaciones más UPDATE en los cuatro recursos editables indicados en el bloque. El control usa privilegios efectivos de catálogo sin intentar DDL ni DML de prueba.

Referencias de [restricciones PostgreSQL 18](https://www.postgresql.org/docs/18/catalog-pg-constraint.html) y [privilegios efectivos](https://www.postgresql.org/docs/18/functions-info.html).

## Historial · No ejecutar estos bloques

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
