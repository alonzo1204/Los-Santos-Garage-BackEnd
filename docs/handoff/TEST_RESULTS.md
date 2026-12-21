# Prompt 18 · Catálogo internacional · 21 de diciembre de 2026

## Clasificación y equipamiento · 21 de diciembre de 2026

Pasaron npm.cmd test (347 pruebas offline en 14 archivos), npm.cmd run typecheck, typecheck:tests, lint y build. Tras catalog:backup y la aplicación autorizada con huella revisada, node scripts/catalog/cli.cjs con enrich-plan, report, coverage y plan confirmó cero ajustes adicionales, cero altas y cero conflictos. SQL de lectura confirmó cero variantes huérfanas. Pasó npm.cmd run catalog:smoke -- classified con RTM, Moped y Ninja 650 ABS. Sin suite persistente ni ensayo de restauración. Ver [pruebas](../../tests/catalog-enrichment.test.ts) y [smoke](../../scripts/catalog/smoke.cjs).

[Cobertura SQL](../CATALOG_COVERAGE_REPORT.md). Trabajo local sin commit ni push. Sin cambios de esquema, API, permisos, integración ni producción. Los apartados siguientes son históricos.

## Corrección de catálogo · 21 de diciembre de 2026

Pasaron npm.cmd test (346 pruebas offline), typecheck, typecheck:tests, lint, build y catalog:smoke -- enriched. La API devolvió PE para Ronco y se comprobó el filtro de cilindrada de Ninja 500 NL. catalog:report y coverage confirmaron la integridad. enrich-plan devolvió cero ajustes y catalog:plan cero altas y cero conflictos. SQL detectó cero variantes huérfanas. La regresión física aislada sigue pendiente.

[Informe de cobertura](../CATALOG_COVERAGE_REPORT.md) · [Fuentes y criterios](../GLOBAL_MOTORCYCLE_CATALOG.md). Cambios locales sobre aa77240, sin commit ni push. Sin cambios de esquema, rutas, permisos, integración ni producción.


## Verificación de metadatos · 19 de diciembre de 2026

Pasaron 346/346 pruebas offline, typecheck, typecheck:tests tras corregir TS7053 en la prueba, lint, build, catalog:report, coverage y catalog:smoke -- global. El replay en memoria quedó vacío. El smoke enriched qued? pendiente hasta el 21 de diciembre. La simulación propone actualizar 6339 filas de desarrollo. Falta autorización y validación posterior. En esta revisión no se escribieron datos en PostgreSQL. [Criterios y procedimiento](../GLOBAL_MOTORCYCLE_CATALOG.md). Sin cambios de esquema, rutas, permisos, integración ni producción.

Después de la carga desde aa77240 se verificaron 212 SKU y slugs demo únicos, 196 publicaciones y 16 borradores, seis rangos de compatibilidad verificados, cero índices inválidos y cero restricciones sin validar. catalog:report, coverage y catalog:smoke -- global correctos. catalog:plan devolvió 19 530 coincidencias sin altas ni conflictos. EXPLAIN ANALYZE de los mismos cuatro SELECT dio 0,331 / 0,269 / 3,408 / 0,037 ms. Heap del informe 58 MiB. Respaldo privado previo de 126002 bytes verificado sin restaurar.

Antes de la carga, npm.cmd test 343/343 en 13 archivos con puerto 1. typecheck, typecheck:tests, lint, build y git diff --check correctos. npm audit pasó de seis avisos a cero. sequelize-cli --version fue rechazado por el guard existente. Se comprobó 6.6.5 en metadatos y js-beautify en memoria. Sin migraciones.

catalog:validate, catalog:report, catalog:backup, catalog:plan y [smoke](../../scripts/catalog/smoke.cjs) de lectura sobre la base original correctos. Backup legible de 126001 bytes con SHA-256, sin restaurar. EXPLAIN ANALYZE de SELECT de modelos, generaciones, variantes NL y compatibilidades dio 5,192 / 0,147 / 0,091 / 0,689 ms, respectivamente. Cero filas NL antes de la carga. Cero índices inválidos. Heap del informe proyectado de 52 MiB en una muestra. No es una prueba de carga.

Preflight Local, npm ci --ignore-scripts y build aislados correctos tras corregir el directorio de comparación de la revisión. Sin ejecución física nueva. El resultado 31/31 es histórico.

Carga ejecutada desde aa77240. Sin cambios en migraciones, permisos, .env, frontend o producción. Sin commit ni push. [Procedimiento](../GLOBAL_MOTORCYCLE_CATALOG.md).

# Prompt 17 · Backend MVP · 19 de diciembre de 2026

Línea base anterior del 19 de diciembre: 311 offline y 31/31 PostgreSQL reportadas por el operador. Codex encontró dos manifiestos archivados y comprobó que el más reciente termina en clean con UUID coincidente. No repitió la infraestructura ni la suite física.

Prompt 17: npm.cmd test dio 340/340 en 13 archivos, incluidos [importador](../../tests/catalog-import.test.ts) e [imágenes](../../tests/product-media.test.ts). Pasaron npm.cmd run typecheck, typecheck:tests, lint, build y git diff --check. Se corrigió una interpolación SQL mal generada detectada en la primera compilación. npm.cmd audit --omit=dev terminó con cero alertas frente a seis iniciales. El almacenamiento remoto y el rollback se probaron con dobles. No se borraron registros reales.

npm.cmd run catalog:validate, :report y :plan confirmaron 109 productos demo, 109 SKU y slugs únicos, cero precios o publicaciones inválidas, cero imágenes principales faltantes o duplicadas, 3 intervalos verificados y 0 restricciones sin validar. Repetición del plan en lectura con 0 altas, 1352 coincidencias y 0 conflictos. Las copias privadas anterior y posterior pasaron lectura pg_restore sin restauración. Hash inicial cotejado y manifiesto de 1045 altas sin archivos pendientes.

[Smoke local](../../scripts/catalog/smoke.cjs) contra desarrollo mediante Supertest sobre el build compilado: cinco recursos de motos, padres, listado, páginas distintas, destacados, facetas, SKU, nombre, MPN, año, detalle, relacionados, compatibilidades, promoción, dos WebP y rechazo sin sesión correctos. Ejecución separada real de login, perfil y logout con configuración privada del operador dio PASS login/me/logout. No se probó el navegador Angular ni un bucket real.

---

# 4.3.7 · Final Integration & Security · 19 de diciembre de 2026

El [caso de regresión](../../tests/public-candidates.test.ts) reprodujo un universal para una variante ausente (1 en vez de 0). Tras corregirlo, npm.cmd test en modo test con loopback y puerto 1 pasó 311/311 en 12 archivos. Pasaron npm.cmd run typecheck, typecheck:tests, lint, build y git diff --check. Verificación de sintaxis de PowerShell y node --check del snapshot aprobadas.

Git del sandbox rechazó el propietario distinto. Se repitió como operador sin cambiar safe.directory. HEAD y origin/main locales del repositorio principal en f3592c2. Clon actualizado por avance rápido desde el repositorio principal, mismo origen. npm.cmd ls --depth=0 --offline correcto. Sin .env privado ni manifiesto activo. pg_ctl status, postmaster.pid y listener coincidieron en PID 10068, 127.0.0.1:55432 y directorio dedicado. Ejecutable 18.4. [run.ps1](../integration/run.ps1) -Stage Local produjo PASS_LOCAL_PREFLIGHT. Es evidencia del proceso y archivos únicamente.

No ejecutados Inspect, Permissions ni Tests. Sin evidencia actual del historial SQL, roles, ACL efectivas, resultados físicos, ausencia de residuos o archivo del nuevo manifiesto. La corrida histórica de 17 no valida esta revisión.

---

# 4.3.6 · Revisión final local · 19 de diciembre de 2026

npm.cmd test en modo test con loopback y puerto 1 pasó 309/309 en 12 archivos. Se añadieron seis [regresiones](../../tests/public-products.test.ts) sobre prioridad de rutas, slugs reservados y proyección del catálogo. Pasaron npm.cmd run typecheck, typecheck:tests, lint, build y git diff --check. Node validó los nueve ejemplos GET sin autenticación de [Postman](../postman/Public-Products.postman_collection.json) y cotejó catálogo y detalle con los JSON del contrato. Las pruebas offline usan dobles y SQLite en memoria, sin ejecutar consultas contra PostgreSQL ni peticiones Postman reales.

---

# 4.3.6 · Public Product API · 18 de diciembre de 2026

npm.cmd test en modo test, host de loopback, puerto de descarte 1 y logs silenciosos pasó 303/303 en 12 archivos. Incluye 38 casos de [HTTP, DTO y consultas](../../tests/public-products.test.ts) con Sequelize simulado y 14 de [selección relacional](../../tests/public-candidates.test.ts) en memoria con node:sqlite sobre Node 24. Los últimos adaptan funciones y sintaxis de PostgreSQL para comprobar candidatos. No validan la proyección JSON ni el plan PostgreSQL. Al inicio fallaron dos entradas booleanas en pruebas Zod y el tipado de update en fixtures. Se corrigieron usando texto HTTP y save. Pasaron npm.cmd run typecheck, typecheck:tests, lint y build, y git diff --check. Se parsearon los nueve ejemplos Postman sin peticiones de red.

[Suite PostgreSQL](../../tests/integration/products.postgres.test.ts) con 27 casos conservados y tres preparados para visibilidad y privacidad, precios e identificadores, y filtrado por moto. Sin ejecutar. No se extrapola el resultado físico histórico de 4.3.2.4.

---

# 4.3.5 · Product Compatibilities · 18 de diciembre de 2026

npm.cmd test con NODE_ENV=test, DB_HOST=127.0.0.1, DB_PORT=1 y LOG_LEVEL=silent pasó 251/251 en 10 archivos. [Suite nueva](../../tests/product-compatibility.test.ts) con HTTP y dobles. [Seguridad](../../tests/config.security.test.ts) con matriz de permisos. Se corrigió TS2345 en la clave del doble de save y se repitieron las comprobaciones. npm.cmd run typecheck, typecheck:tests, lint y build aprobados. Postman validado estáticamente con Node (nueve solicitudes, cuerpos y scripts), sin enviar peticiones.

[Suite física](../../tests/integration/products.postgres.test.ts) preparada con 24 casos anteriores y tres adicionales de unicidad, FK, carreras, revisión e invalidación y rollback de auditoría. Ninguno ejecutado en esta entrega. Los resultados históricos no prueban el esquema ni los permisos actuales.

---

# 4.3.4 · 18 de diciembre de 2026

- npm.cmd test offline con puerto de descarte 1, 204/204 en 9 archivos, 5,02 s. Incluye 48 casos de tests/product-media.test.ts y uno adicional en tests/config.security.test.ts. HTTP con Supertest y dobles de Sequelize. Se comprobaron CRUD, pertenencia, acceso parcial, URLs, rutas de objeto, JSONB, orden, privacidad, conflictos y rollback simulado.
- Pasaron npm.cmd run typecheck, typecheck:tests, lint y build. git diff --check sin errores, con avisos de finales de línea. Validados JSON y sintaxis de scripts de Postman (11 solicitudes y 10 rutas, sin envíos).
- 24 casos físicos preparados sin ejecutar. Tres de listings (duplicados y SKU, carrera con desactivación, rollback e idempotencia), dos de imágenes (promoción concurrente e índice, rollback y desactivación), dos de atributos (unicidad normalizada y pertenencia, rollback de visibilidad y borrado) y los 17 anteriores.
- Histórico separado: 155 pruebas offline en 4.3.3. Solo 4.3.2.4 tiene evidencia física de 17/17 reportada por el operador. Sin cambios al clúster.

## Historial · No ejecutar estos procedimientos

# 4.3.3 · 18 de diciembre de 2026

- Cierre 4.3.2.4. Operador reportó 17/17 físicas, 1/1 archivo, 4,21 s, PASS_CLEAN, PASS_HISTORY y PASS_SCHEMA_ACL. Regresión histórica de 111/111 offline y controles anteriores aprobados. Total histórico de 128 entre ambas ejecuciones.
- Ejecución nueva de Codex. npm.cmd test offline con puerto 1, 155/155 en ocho archivos, 3,45 s, incluidas 44 pruebas nuevas de validación y HTTP con dobles Sequelize. npm.cmd run typecheck, typecheck:tests, lint y build pasaron tras corregir tipos de los dobles. Los conflictos y rollback de listings son simulados. No se repitieron pruebas físicas ni se ejecutaron seeders o migraciones.
- git diff --check terminó con código 0 y avisos LF/CRLF. Se validaron la sintaxis del seeder y los ocho pares de ejemplos de Postman (JSON y sintaxis de scripts, sin envío HTTP).
- Los resultados históricos de PostgreSQL no certifican los nuevos endpoints. Ver [pendientes](PENDING_REVIEW.md).

## Historial · No ejecutar procedimientos previos

# Prompts 10 y 11 · 18 de diciembre de 2026

git diff --check terminó con código 0 y avisos de conversión LF/CRLF.

- Operador, Prompt 9.1: PASS_SCHEMA, COMMIT OK, PASS_RUNNER y PASS_ACL. Infraestructura, ocho migraciones y permisos aceptados. No se repitió la preparación.
- Codex, preflight local: principal 57df1a1 y clon 8dad4c8 con diferencias documentales únicamente. Una escucha 127.0.0.1:55432, PostgreSQL 18.4 ready, PID, ejecutable y directorio coincidentes. Cero coincidencias de archivos privados y variables filtradas, sin pgpass estándar ni manifiesto activo antes de la corrida.
- Codex, regresión nueva: npm.cmd test en modo offline con puerto 1, 111/111 en 7 archivos, 12,03 s. npm.cmd run typecheck, typecheck:tests, lint y build terminaron con código 0. Sintaxis del procedimiento revisada con ScriptBlock.Create y node --check.
- Sin resultados físicos recibidos todavía. Los 17 casos incluyen unicidad y FK, promoción concurrente, cuatro carreras con padres, edición serializable, rollback de catálogo e identificadores y nueve casos de auditoría de marcas y categorías. No inferir éxito ni limpieza por ausencia previa del manifiesto.

## Historial

# Prompt 9.1 · 18 de diciembre de 2026

**Reportado.** El operador ejecutó migraciones e inspección, sin aportar la salida. No se certifican ocho aplicaciones exitosas por ese solo informe.

**Comprobado por Codex.** Principal inicialmente limpio en 63c9494. Clon independiente en 8dad4c8 con cambios documentales en AGENTS.md y guía. La diferencia publicada es documental. Get-NetTCPConnection, Get-Process y postmaster.pid confirmaron una escucha 127.0.0.1:55432, binario 18.4, PID y directorio previstos en estado ready. Revisión estática de las ocho migraciones mediante lectura y análisis de sintaxis de createTable sin invocar up. En las 19 tablas se esperan 19 PK (compuesta en role_permissions), 18 FK, 16 UNIQUE, 28 CHECK y 144 columnas obligatorias. Se añade sequelize_meta con PK name. El inventario por migración figura debajo.

**Procedimiento documental.** Se corrigió un error de sintaxis del borrador. ScriptBlock.Create pasó, se verificó un único COMMIT y coincidencia de GRANT y NOLOGIN con la guía. Con respuestas simuladas en memoria y sin psql, el rechazo de esquema y la cancelación se detuvieron en la primera llamada, el fallo transaccional en la segunda y la ruta completa llegó a la tercera. git diff --check salió 0 con avisos LF/CRLF. Estas simulaciones no validan SQL ni permisos físicos.

**Pendiente.** SQL real de estructura y conteos, índices válidos, expresiones CHECK, matriz de permisos, NOLOGIN y login efectivo del runner. Codex no ejecutó SQL, migraciones ni pruebas persistentes. Los resultados de 8.3 y los controles estáticos del Prompt 9 son históricos.

## Historial · No ejecutar estos bloques

# Prompt 9 · 18 de diciembre de 2026

**Reportado por el operador.** Prompt 8.3 produjo PASS lsg_it_admin, PASS lsg_it_migrator y PASS lsg_it_runner. Confirmó claves nuevas, diferentes entre sí e independientes de desarrollo. Estos resultados respaldan base vacía sin historial y privilegios iniciales del migrador en esa ejecución. Codex no autenticó esos roles.

**Ejecutado por Codex.** git status, rev-parse y diff entre 8dad4c8 y 0bb8f77. Principal limpio al inicio, mismo origin, diferencias publicadas exclusivamente documentales. Clon 8dad4c8 con cambios locales solo en AGENTS.md y guía, coincidentes con principal. Inventario de ocho archivos idéntico a files de test-schema.cjs. Sin archivos privados, variables prohibidas ni manifiestos detectados según filtros. Sesión sin elevar. Get-NetTCPConnection y Get-Process, PID y directorio de postmaster.pid confirmaron una escucha 127.0.0.1:55432, PostgreSQL 18.4 ready en el directorio autorizado. HBA en disco coincide con guía.

En principal pasaron npm.cmd run typecheck, npm.cmd run typecheck:tests, npm.cmd run lint y npm.cmd run build. Bloque interactivo validado sintácticamente con ScriptBlock.Create, sin ejecución. git diff --check salió 0 con avisos LF/CRLF. Las 111 pruebas no persistentes son históricas. No se ejecutaron pruebas físicas.

**Pendiente de evidencia actual.** Validar nuevamente la base vacía al iniciar la ventana. Codex no ejecutó migrate, status, SQL, GRANT ni NOLOGIN. Inventario esperado por migración, sin aplicación confirmada:

| Fecha e identificador | Tablas previstas |
|---|---|
| 20261125160506 | roles |
| 20261125160910 | users |
| 20261126155013 | permissions |
| 20261126155025 | role_permissions |
| 20261126155029 | auth_sessions |
| 20261126155034 | audit_logs |
| 20261126200734 | motorcycle_brands, motorcycle_segments, motorcycle_models, motorcycle_generations, motorcycle_variants |
| 20261127121444 | product_brands, categories, products, product_identifiers, product_listings, product_images, product_attributes, product_compatibilities |

La CLI debe añadir solo sequelize_meta. Validación física, índices y permisos finales pendientes.

## Historial

# Prompt 8.3 · Evidencia del 18 de diciembre de 2026

**Aprobado en Windows.** Get-NetTCPConnection, Get-Process, postgres --version, PG_VERSION y postmaster.pid coinciden en PostgreSQL 18.4, un listener 127.0.0.1:55432, PID del binario esperado, estado ready y directorio LSG-Integration-PG18 sin redirección. Get-Acl mostró propietario actual, herencia bloqueada y tres concesiones de control total heredables dentro del conjunto operador, SYSTEM y administradores. Cuatro líneas activas de pg_hba.conf idénticas en orden a la guía, archivo sin redirección. Tres directivas previstas presentes en postgresql.conf. Aún falta verificar configuración efectiva, interpretación HBA y credenciales por SQL.

**Checkout.** git status, rev-parse, rev-list y diff mostraron principal limpio al inicio en 739498f y clon separado en 8dad4c8 con mismo origin, un commit documental detrás. Solo AGENTS.md y la guía modificados localmente en el clon, coincidentes con el principal. src/config/test-target.cjs, test-schema.cjs y db-command.cjs coinciden al normalizar CRLF. La revisión estática confirmó destino fijo, identidad, roles, argumentos, historial e inventario protegidos. Sin manifiesto activo. Operador local sin elevar. Cero coincidencias de archivos privados y nombres de variables sensibles según filtros, sin pgpass.conf estándar. Sin uso de credenciales en esta auditoría. La independencia de las claves exige confirmación del operador.

**Fallos y pendientes.** Sin fallo confirmado en comprobaciones locales. No se verificaron por SQL bases, propietarios, locale, tablas, historial, HBA, SCRAM, roles, permisos ni search_path. La rutina manual solo se comprobó sintácticamente en PowerShell. Las 111 pruebas aprobadas son históricas. No se repitieron ni se ejecutaron los 17 casos físicos.

## Historial

# Validación nativa · 17 de diciembre de 2026

- git status -sb, git rev-parse, git ls-remote y git diff --name-status confirmaron origin común y main publicado en 8dad4c8. Se ejecutó git fetch, se preservaron las cuatro notas con hashes verificados y se aplicaron git restore --worktree limitado a ellas y git merge --ff-only. Después se sincronizaron únicamente guía y AGENTS.md.
- Node confirmó coincidencia exacta de los ocho nombres ordenados en migrations con files de src/config/test-schema.cjs. git diff --check sin errores, con avisos LF/CRLF.
- Get-ChildItem con filtros dio cero archivos privados de entorno o .npmrc, cero variables sensibles según nombres y sin pgpass.conf estándar. No se examinaron otros almacenes ni contenidos privados.
- Node 24.19.0, npm ls --all correcto. Instalación previa con npm ci --ignore-scripts. Las 396 entradas instaladas coinciden en versión e integridad declarada con package-lock.json. Carga de bcrypt y transformación esbuild correctas. Sin reinstalación.
- WindowsIdentity y WindowsPrincipal confirmaron operador local sin elevar. Get-Acl mostró propiedad y control total del operador en checkout, node_modules y directorio padre, con lectura y ejecución heredadas adicionales. DirectoryInfo.Create con ACL protegida creó el destino previamente inexistente. Get-Acl confirmó solo operador, SYSTEM y administradores con control total heredable, sin herencia externa. Cero entradas.
- GetActiveTcpListeners sin escucha 55432. postgres, initdb, pg_ctl y psql --version devolvieron 18.4. CultureInfo es-PE ANSI 1252. Locale del servidor pendiente. Se analizaron seis bloques PowerShell y se ejecutó con éxito solo el preflight anterior a initdb.
- Sin conexión PostgreSQL, SQL, migraciones, seeders, pruebas persistentes ni verificación posterior. No se ejecutó la suite de aplicación en este trabajo documental y operativo.

## Historial

# Diagnóstico del host · 17 de diciembre de 2026

- git status -sb y git rev-parse --short HEAD confirmaron main limpio en cdff693 antes de documentar.
- Get-Command para docker, docker-compose y dockerd sin resultados. Test-Path negativo en rutas habituales consultadas. Get-Service y Get-Process sin coincidencias Docker. GetFiles sobre tuberías locales sin docker_engine ni dockerDesktopLinuxEngine. CLI, Compose y versión de Engine no disponibles para consulta. Sin evidencia de motor local activo.
- wsl.exe --version devolvió 1 y --status devolvió 50. Ambos informan WSL sin instalar. GetActiveTcpListeners mostró cero escuchas TCP en 55432 en ese momento.
- Get-CimInstance detectó Windows 11 Home Single Language x64 build 26200. Consulta CIM restringida denegada y repetida con permiso de lectura en el host. 12 GiB, HypervisorPresent=True, VirtualizationFirmwareEnabled=False y SecondLevelAddressTranslationExtensions=False. No inferir capacidad WSL 2 solo del hipervisor. Validar firmware y CPU.
- Revisión estática de código y documentación. No se instaló software, descargaron imágenes, iniciaron contenedores ni contactó PostgreSQL. Sin ejecución de pruebas, build, migraciones o seeders. No hay evidencia funcional de Docker, locale Linux o conectividad entre contenedores.

## Historial

# Autorización 2 · Preflight de solo lectura en b51a641

| Comprobación ejecutada | Resultado |
|---|---|
| `Get-Content` y `Select-String` sobre AGENTS, guía, DATABASE, SECURITY y cuatro archivos de handoff | Requisitos revisados antes de intervenir |
| `git status --short --branch` y `git log -1 --format=%H` | main sin cambios iniciales, HEAD `b51a64187a7c0b06262b03ec20bf0cecd72db375` |
| `initdb.exe --version`, `pg_ctl.exe --version`, `psql.exe --version` desde el directorio bin de PostgreSQL 18 | Los tres devolvieron 18.4 |
| `node --version`, `$PSVersionTable.PSVersion`, `Test-Path -LiteralPath node_modules` | Node 24.19.0, PowerShell 5.1, directorio de dependencias presente. No se certificó el lockfile instalado |
| `WindowsIdentity.GetCurrent()` y `WindowsPrincipal.IsInRole` | Cuenta local, no elevada, distinta de SYSTEM. No se acreditó uso exclusivo para integración |
| `IPGlobalProperties.GetActiveTcpListeners()` | Sin escuchas TCP en 55432 al observar. Dos entradas en 5432. Sin conexión a esos puertos. No se comprobó política de salida ni se reservó el puerto |
| `Join-Path`, `Test-Path` y comparación de rutas | `%LOCALAPPDATA%\LSG-Integration-PG18` inexistente y fuera del repositorio para esta cuenta. Recalcular en la sesión dedicada. ACL exclusivas pendientes |
| `CultureInfo.GetCultureInfo('es-PE')` y `TextInfo.ANSICodePage` | Spanish (Peru), 1252. No demuestra todavía la aceptación del literal por initdb ni los valores efectivos del clúster |
| Filtro de nombres con `Get-ChildItem Env:` y `Test-Path -LiteralPath .env` | Cero coincidencias entre las variables sensibles revisadas. Archivo privado presente. No se leyó su contenido |

**Resultado:** requisito de aislamiento de archivos incumplido. Se detuvo antes de configurar o crear recursos. No se ejecutaron SQL, conexiones de diagnóstico, migraciones, seeders ni pruebas. No hubo comprobación posterior porque no se creó ninguna instancia. Las escuchas de 5432 no permiten inferir el estado de sus datos.

## Resultados anteriores · Autorización 1 · 17 de diciembre de 2026

[Estado](CURRENT_STATUS.md) · [Implementación](LATEST_IMPLEMENTATION.md) · [Revisión](PENDING_REVIEW.md)

| Comando | Evidencia |
|---|---|
| `npm run typecheck` | Salida 0 |
| `npm run typecheck:tests` | Salida 0, incluye pruebas persistentes y configuraciones |
| `npm run build` | Salida 0. Se verificó la presencia de test-target.cjs y test-schema.cjs compilados |
| `npm run lint` | Salida 0 |
| `npm test` | 111 aprobadas en siete archivos sin PostgreSQL. Uso de HTTP local de Supertest |
| `git diff --check` | Sin errores en cambios rastreados. Advertencias de normalización de finales de línea Windows |
| `npm run test:postgres` | No ejecutado. 17 casos preparados |
| CLI, instancia, roles, migraciones, seeders | No ejecutados |

El perfil normal excluye tests/integration, deshabilita la lectura de archivos de entorno y aborta en beforeConnect. Se verificó mediante un doble que la adquisición de socket no llega al conector. La identidad posterior a la conexión y el catálogo se probaron con respuestas simuladas. Se corrigieron durante la implementación el acceso al nombre estático del modelo, los tipos del evento de auditoría y la configuración de ESLint para CommonJS.

Se contrastaron los ocho nombres del manifiesto con los archivos de [migraciones](../../migrations). La revisión de los comandos de la [guía](../INTEGRATION_TEST_SETUP.md) es estática. No prueba permisos efectivos, compatibilidad de la instancia, eficacia física de las barreras ni reversión real.

El diagnóstico READ ONLY anterior se conserva en el historial Git de este archivo en `5239cb2`. No se repitieron aquellas consultas. La base preexistente queda excluida.
