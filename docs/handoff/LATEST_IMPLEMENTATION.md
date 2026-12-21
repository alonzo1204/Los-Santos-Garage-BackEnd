# Prompt 18 · Catálogo internacional · 21 de diciembre de 2026

## Clasificación y equipamiento · 21 de diciembre de 2026

[Clasificador](../../scripts/catalog/classify.cjs) y [reglas y fuentes](../../data/catalog/classification.json) producen [datos técnicos](../../data/catalog/technical.json). El [aplicador](../../scripts/catalog/enrich.cjs) completó únicamente valores vacíos con 20 países de motos, 4 de productos, 2719 segmentos (1495 ciclomotores), 3571 transmisiones y 122 indicaciones positivas de ABS. La simulación inicial detectó una clasificación previa de Ninja ZX-6R que se preservó.

[Cobertura SQL](../CATALOG_COVERAGE_REPORT.md). Trabajo local sin commit ni push. Sin cambios de esquema, API, permisos, integración ni producción. Los apartados siguientes son históricos.

## Corrección de catálogo · 21 de diciembre de 2026

Se completaron 165 países de marcas de motos y 113 de productos. Royal Enfield pasó de IN a GB como origen histórico. También se completaron 88 segmentos, 5899 cilindradas, 5969 cantidades de cilindros y 5638 códigos de motor. El [CLI](../../scripts/catalog/cli.cjs) y el [adaptador de correcciones](../../scripts/catalog/enrich.cjs) registraron las diferencias en un manifiesto privado.

[Informe de cobertura](../CATALOG_COVERAGE_REPORT.md) · [Fuentes y criterios](../GLOBAL_MOTORCYCLE_CATALOG.md). Cambios locales sobre aa77240, sin commit ni push. Sin cambios de esquema, rutas, permisos, integración ni producción.


## Verificación de metadatos · 19 de diciembre de 2026

Se añadieron [fuentes](../../data/catalog/enrichment.json), [adaptador RDW](../../scripts/catalog/engines.cjs), [plan y corrección transaccional](../../scripts/catalog/enrich.cjs) y pruebas de regresión. El CLI conserva los controles de destino, respaldo y manifiestos. La única sustitución propuesta de un valor no vacío es Royal Enfield de IN a GB. La simulación propone actualizar 6339 filas de desarrollo. Falta autorización y validación posterior. En esta revisión no se escribieron datos en PostgreSQL. [Criterios y procedimiento](../GLOBAL_MOTORCYCLE_CATALOG.md). Sin cambios de esquema, rutas, permisos, integración ni producción.

[Adquisición](../../scripts/catalog/fetch.cjs) y [normalización](../../scripts/catalog/global.cjs) por fuente y marca. [CLI](../../scripts/catalog/cli.cjs) con identidad de sesión, claves indexadas, lotes parametrizados y revisión de preservación. [Datos](../../data/catalog/global/manifest.json) con 5343 nombres y evidencia regional. 189 de 374 nombres previos tienen un tipo NL en el suplemento. Se importaron 103 productos demo adicionales y aplicaciones US del colín Kawasaki. [Dependencias](../../package.json) y [huellas de integración](../integration/run.ps1) actualizadas.

Carga ejecutada desde aa77240. Sin cambios en migraciones, permisos, .env, frontend o producción. Sin commit ni push. [Procedimiento](../GLOBAL_MOTORCYCLE_CATALOG.md).

# Prompt 17 · Backend MVP · 19 de diciembre de 2026

[CLI](../../scripts/catalog/cli.cjs) y [dataset](../../data/catalog/manifest.json) con protección por destino, huella, backup, plan, importación serializable, reporte y rollback selectivo. Dos autorizaciones separadas del propietario. Registro de 4 permisos y 8 vínculos seguido de 1045 altas, 307 coincidencias preservadas y 0 conflictos. [Totales por tabla](../DATABASE.md). Fuente vPIC para nombres y fabricante para la ficha Ninja 500 US. El catálogo técnico sigue siendo parcial.

[Storage](../../src/modules/products/images/storage.ts) y [rutas](../../src/modules/products/images/media.routes.ts) con RBAC, WebP, claves de servidor, lectura privada mediada y limpieza de huérfanos. Compatibilidad con URL relativa para [Angular](../FRONTEND_API_CONTRACT.md). Ver [contrato administrativo](../ADMIN_FRONTEND_API_CONTRACT.md). Se añadieron sharp y @google-cloud/storage y se fijó uuid 11.1.1 tras la auditoría de dependencias. Sin claves remotas ni recursos provisionados.

---

# 4.3.7 · Final Integration & Security · 19 de diciembre de 2026

El clon avanzó desde 8dad4c8 tras verificar y respaldar las dos modificaciones documentales idénticas a 739498f. Sin cambios de migraciones ni lockfile. Se copiaron seis archivos funcionales y de pruebas y cuatro [archivos operativos](../integration), verificados por hash. El clon no sustituye los handoffs del repositorio principal.

[Consulta pública](../../src/modules/products/public/public-product.service.ts) exige rama activa y año válido para incluir universales con ID. [Errores](../../src/middlewares/error.middleware.ts) evita registrar objetos del driver. [Guard](../../src/config/test-target.cjs) exige 18.4. [Suite](../../tests/integration/products.postgres.test.ts) conserva 30 casos, añade uno y amplía cobertura de páginas vacías y filtros. Ver [contrato](../FRONTEND_API_CONTRACT.md).

---

# 4.3.6 · Revisión final local · 19 de diciembre de 2026

En el [router](../../src/modules/products/public/public-product.routes.ts) las colecciones hijas tienen prioridad sobre el alias de detalle. Así se preservan /by-slug/related y /by-slug/compatibilities para el producto by-slug. El [servicio](../../src/modules/products/public/public-product.service.ts) excluye textos largos de detalle de las páginas de catálogo y proyecta items como un valor JSONB. Se conserva el contrato HTTP de listas y detalle. Ver [reglas para Angular](../FRONTEND_API_CONTRACT.md).

---

# 4.3.6 · Public Product API · 18 de diciembre de 2026

[Montaje](../../src/routes/index.ts) y [rutas públicas](../../src/modules/products/public/public-product.routes.ts) anónimas. Siete operaciones y alias by-slug. [Servicio](../../src/modules/products/public/public-product.service.ts) con filtros enlazados, intersección de años y paginación previa a colecciones. [DTO](../../src/modules/products/public/public-product.dto.ts) con SKU público, precios en texto, imágenes activas y atributos públicos. OEM y MPN solo en búsqueda normalizada. Sin modificación del contrato administrativo. [Postman](../postman/Public-Products.postman_collection.json) incluye ejemplos sintéticos. Angular construye la consulta de WhatsApp con el número autorizado.

---

# 4.3.5 · Product Compatibilities · 18 de diciembre de 2026

[Módulo](../../src/modules/products/compatibilities) con servicio, controller, router y Zod. Montaje en product.routes.ts y product.admin.routes.ts. shared/product-child.ts bloquea el producto y entrega tipo y estado en la misma transacción. Decisiones de revisión con products.update y motorcycles.manage. Solo SPECIFIC activo verificable. Cambios técnicos o de fuente reinician la revisión. Las notas la conservan. El índice existente evita duplicados abiertos. Se bloquean dictámenes activos contradictorios. Ver [API y Postman](../API.md).

[Guard](../../src/config/test-schema.cjs) ampliado con índice, FK, CHECK y privilegios. [Fixtures](../../tests/integration/fixtures.ts) registran los identificadores y fechas de las filas de compatibilidad y motos en manifiesto. Limpieza en orden inverso de dependencias. Sin migraciones nuevas.

---

# 4.3.4 · 18 de diciembre de 2026

Diez endpoints bajo /admin/products/:productId. Reutilizan modelos, FK, índice parcial y restricción de clave existentes. Ver [router](../../src/modules/products/product.routes.ts), [imágenes](../../src/modules/products/images), [atributos](../../src/modules/products/attributes) y [bloqueo de producto](../../src/modules/products/shared/product-child.ts). Transacciones con auditoría, permisos products.*, orden determinista y controles de pertenencia. El backend no descarga, sube ni elimina archivos remotos. [API](../API.md) y [colección](../postman/Product-Images-Attributes.postman_collection.json).

Se ampliaron src/config/test-schema.cjs, tests/integration/fixtures.ts y products.postgres.test.ts. La misma política de inventario, manifiesto y marcas temporales cubre ahora las tres tablas adicionales antes de limpiar los productos. Se conservan las ocho migraciones y los 17 casos físicos anteriores.

## Historial · No ejecutar estos procedimientos

# 4.3.3 · Implementación administrativa · 18 de diciembre de 2026

Se reutilizaron ProductListing, su FK única y DECIMAL(12,2). [Servicio](../../src/modules/products/listings/product-listing.service.ts), controlador, esquema y rutas bajo /admin/products/listings. RBAC por operación, estados mediante action, publicación con fecha del servidor, filtros paginados y auditoría transaccional. El catálogo bloquea la desactivación de productos publicados. Precios como texto decimal normalizado. Sin DDL ni ejecución del seeder de permisos. [Contrato y Postman](../API.md).

## Historial · No ejecutar procedimientos previos

# Prompts 10 y 11 · 18 de diciembre de 2026

Sin cambios funcionales. El bloque único de PENDING_REVIEW.md utiliza la sección 4 de la guía, el perfil vitest.postgres.config.mts y npm.cmd run test:postgres en el checkout independiente. Las lecturas previas y posteriores reutilizan test-target.cjs y test-schema.cjs, comprueban 19 tablas vacías y comparan historial, metadatos e información de permisos visible al runner. El manifiesto se archiva solo tras limpieza en tests/integration/fixtures.ts.

Revisión enfocada en src/modules/products/product.admin.routes.ts, catalog/product.schema.ts, servicios de catálogo, marcas, categorías e identificadores y src/middlewares/error.middleware.ts. Permisos diferenciados, PATCH sin isActive, auditoría transaccional, bloqueos y respuesta 409 para conflictos. La inspección estática no demuestra el comportamiento concurrente en PostgreSQL. No se observaron secretos en las salidas revisadas.

## Historial

# Prompt 9.1 · 18 de diciembre de 2026 · Solo documentación

Se compararon las ocho migraciones, src/config/test-schema.cjs y la sección 3 de docs/INTEGRATION_TEST_SETUP.md. El procedimiento en PENDING_REVIEW.md comienza en modo de lectura y requiere revisión expresa de los CHECK e índices. La segunda sesión administrativa comprueba de nuevo la estructura bajo bloqueo, aplica solo los GRANT previstos y NOLOGIN, comprueba permisos efectivos antes del COMMIT y exige luego una nueva conexión de runner. Cualquier discrepancia detiene el procedimiento. Sin cambios en código funcional ni migraciones.

## Historial · No ejecutar estos bloques

# Prompt 9 · Preparación · 18 de diciembre de 2026

Revisados AGENTS.md, guía, documentación de contexto, arquitectura, base, seguridad, roadmap y handoffs, package.json, .sequelizerc, src/config/{db-command,test-target,test-schema,sequelize}.cjs y las ocho migraciones. No se identificó contradicción que requiera cambiar código. El clon conserva la revisión funcional aprobada. No hubo sincronización, cambios de lógica ni escrituras SQL.

Se incorporó en PENDING_REVIEW.md un procedimiento para el operador que repite la validación autenticada previa y usa exclusivamente los dos scripts protegidos en orden. Separa la inspección de la transacción de privilegios. Si falla una migración, detenerse sin revertir ni reintentar. El modelo local sigue confiando en el operador y el código, sin bloqueo de red ni separación de cuentas.

## Historial

# Prompt 8.3 · Auditoría de solo lectura · 18 de diciembre de 2026

Solo se actualizaron los cuatro handoffs del repositorio principal. Se agregó un bloque manual en PENDING_REVIEW.md para tres sesiones psql sin guardar contraseñas. Verifica los permisos directos sobre public en postgres por ACL, distinguiéndolos del USAGE heredado de PUBLIC. Las otras dos sesiones verifican permisos efectivos en lsg_integration_test.

El operador reportó errores previos de confirmación de claves, concesiones en postgres y una parada. El reinicio es compatible con el estado observado. Las correcciones de credenciales y permisos no se dan por comprobadas. No hubo conexiones a bases, cambios de infraestructura, SQL, migraciones, seeders ni pruebas por parte de Codex.

## Historial

# Preparación nativa · 17 de diciembre de 2026

- LSG-Integration-Tests avanzó de cdff693 a 8dad4c8 mediante fast-forward. Se preservaron las cuatro notas locales anteriores con copias verificadas en .git/handoff-cdff693-local del clon. El cambio publicado solo afectaba handoffs.
- AGENTS.md y docs/INTEGRATION_TEST_SETUP.md reflejan la aprobación expresa. Copias locales idénticas en el clon, sin commit. Se conservan src/config/test-target.cjs, src/config/test-schema.cjs y la separación de etapas.
- Se creó únicamente el directorio vacío %LOCALAPPDATA%\LSG-Integration-PG18 con ACL protegida desde su creación. Se documentaron controles previos, comandos interactivos y consultas posteriores. Sin cambios en el servicio existente, archivos de entorno, firewall ni cuentas.

## Historial

# Diseño propuesto, sin implementación · 17 de diciembre de 2026

- Futuro compose.integration.yaml con proyecto exclusivo, servicio db PostgreSQL 18 Debian fijado por digest, network_mode: none, sin ports. Escucha exclusiva en 127.0.0.1:55432. Volumen nombrado exclusivo en /var/lib/postgresql para PG18. Rechazar volúmenes ajenos o inicialización parcial. Sin borrado automático.
- Migrador y runner bajo perfiles explícitos, network_mode: service:db. Comparten solo el espacio de red necesario para loopback. El localhost de Windows queda fuera. Un bridge con hostname db o publicar 55432 hacia 5432 incumpliría src/config/test-target.cjs, que contrasta configuración e inet_server_addr/port reales. Validar este diseño en Docker Desktop antes de adoptarlo.
- Healthcheck pg_isready por TCP en el destino exacto con base y rol explícitos, seguido de validación autenticada independiente. No confundir disponibilidad con identidad. Bootstrap separado en docker/integration/ con initdb, SCRAM y HBA restrictivo incluso para sockets. Solo lsg_it_admin administra, lsg_it_migrator tiene USAGE y CREATE en public, lsg_it_runner solo USAGE. Revocar PUBLIC según la guía. No crear lsg_disabled ni otorgar permisos de negocio en esta etapa.
- Futuro docker/integration/Dockerfile con Node 24 Linux, npm ci desde lock revisado, usuario sin privilegios y contexto mínimo exportado de Git por lista permitida. Añadir .dockerignore defensivo. Sin montaje del checkout, perfiles, socket Docker, datos de PostgreSQL ni secretos del administrador en Node. Desactivar lectura implícita de .env por Compose desde un directorio limpio y entorno permitido. Credenciales distintas por proceso mediante entrada privada sin eco, sin argumentos, YAML ni variables de configuración persistidas en Docker. Mantener LSG_IT_PASSWORD únicamente en el proceso correspondiente.
- Conservar raíz de trabajo, .sequelizerc, package.json, src/config/db-command.cjs, test-target.cjs y test-schema.cjs. Mantener db:integration:migrate, db:integration:status y test:postgres en etapas autorizadas. Ocho migraciones exactas, historial, 19 tablas finales y permisos por rol. Persistir .lsg-runs en volumen separado vinculado al clúster para tests/integration/fixtures.ts. Mantener bloqueo y parada ante manifiesto pendiente.
- Referencias de diseño [red Compose](https://docs.docker.com/compose/how-tos/networking/) e [imagen PostgreSQL](https://github.com/docker-library/docs/blob/master/postgres/README.md).

## Historial

# Autorización 2 · Sin cambios de infraestructura

En `b51a641` se inspeccionaron los requisitos y el host de Windows. La presencia de un archivo privado en el checkout impidió continuar. Solo se actualizaron los cuatro archivos de este directorio. No se modificaron código, configuración, archivos privados, políticas de Windows, instancias ni datos. No se ejecutaron initdb, pg_ctl ni psql con acciones distintas de mostrar la versión.

Los resultados de la inspección están en [TEST_RESULTS.md](TEST_RESULTS.md). La última implementación de código sigue siendo la siguiente.

## Autorización 1 · Cambios sobre 5239cb2

**17 de diciembre de 2026** · [Estado](CURRENT_STATUS.md) · [Resultados](TEST_RESULTS.md)

## Configuración y controles

- [test-target.cjs](../../src/config/test-target.cjs) concentra identidad, host, puerto, roles, habilitación y controles antes y después de conectar. [test-schema.cjs](../../src/config/test-schema.cjs) compara inventario, historial, propietarios, permisos, cinco índices únicos, FK y restricciones críticas. No certifica equivalencia completa del DDL.
- [env.ts](../../src/config/env.ts) y [database.ts](../../src/config/database.ts) conservan el flujo normal de desarrollo. Los perfiles de pruebas omiten dotenv. [Plantilla](../../.env.example) actualizada. La contraseña de integración se recibe en una variable de proceso independiente.
- [Scripts](../../package.json), [validador CLI](../../src/config/db-command.cjs), [configuración CLI](../../src/config/sequelize.cjs) y [.sequelizerc](../../.sequelizerc) separan el migrador, validan argumentos y rechazan sustituciones de destino. [ESLint](../../eslint.config.mjs) reconoce __dirname en CommonJS.
- [Vitest normal](../../vitest.config.mts) usa valores efímeros, puerto inhabilitado y bloqueo de conexión. [Vitest PostgreSQL](../../vitest.postgres.config.mts) exige el rol runner. [Regresiones](../../tests/config.security.test.ts) comprueban combinaciones válidas e inválidas sin servidor.

## Integración preparada

[fixtures.ts](../../tests/integration/fixtures.ts) reserva una sesión observadora, bloqueo consultivo y UUID de corrida. El manifiesto de claves y marcas de creación se excluye mediante [.gitignore](../../.gitignore). La limpieza usa una transacción y compara la identidad de las filas antes de borrar por clave. Residuos, claves ajenas o manifiesto activo impiden proseguir. No se reutilizan permisos preexistentes.

[products.postgres.test.ts](../../tests/integration/products.postgres.test.ts) comprueba unicidad directa y por HTTP, errores de FK, promociones simultáneas y carreras entre estados. Los hooks sincronizan lecturas bloqueantes y exigen PID y XID distintos. Se esperan ambas solicitudes con allSettled. Se inyectan fallos después de crear el registro de auditoría y se relee desde el observador. Se incluyen altas, ediciones, activaciones, desactivaciones y cambio de padre. No se cambiaron servicios de negocio ni migraciones.

## Documentación

[AGENTS](../../AGENTS.md), [contexto](../PROJECT_CONTEXT.md), [arquitectura](../ARCHITECTURE.md), [base de datos](../DATABASE.md), [seguridad](../SECURITY.md), [roadmap](../ROADMAP.md), [historial](../DEVELOPMENT_LOG.md), [guía de Windows](../INTEGRATION_TEST_SETUP.md) y los cuatro documentos de handoff.
