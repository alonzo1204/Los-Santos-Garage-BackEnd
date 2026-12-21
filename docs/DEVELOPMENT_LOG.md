# Historial de desarrollo

## Clasificación y equipamiento · 21 de diciembre de 2026

En lsg_development se completaron 6408 filas y se añadió Moped en una transacción autorizada con respaldo privado legible. SQL confirmó país en 258/335 marcas de motos y 118/119 de productos, segmento en 2809/5502 modelos y transmisión en 3573/6970 variantes. ABS figura en 125 como presente y en 2 como ausente. Se mantienen 5214 generaciones y 6970 variantes.

[Clasificador](../scripts/catalog/classify.cjs) y [reglas y fuentes](../data/catalog/classification.json) producen [datos técnicos](../data/catalog/technical.json). El [aplicador](../scripts/catalog/enrich.cjs) completó únicamente valores vacíos con 20 países de motos, 4 de productos, 2719 segmentos (1495 ciclomotores), 3571 transmisiones y 122 indicaciones positivas de ABS. La simulación inicial detectó una clasificación previa de Ninja ZX-6R que se preservó.

Pasaron npm.cmd test (347 pruebas offline en 14 archivos), npm.cmd run typecheck, typecheck:tests, lint y build. Tras catalog:backup y la aplicación autorizada con huella revisada, node scripts/catalog/cli.cjs con enrich-plan, report, coverage y plan confirmó cero ajustes adicionales, cero altas y cero conflictos. SQL de lectura confirmó cero variantes huérfanas. Pasó npm.cmd run catalog:smoke -- classified con RTM, Moped y Ninja 650 ABS. Sin suite persistente ni ensayo de restauración.

[Cobertura SQL](CATALOG_COVERAGE_REPORT.md). Trabajo local sin commit ni push. Sin cambios de esquema, API, permisos, integración ni producción. Los apartados siguientes son históricos.

## Corrección de catálogo · 21 de diciembre de 2026

Se actualizaron 6339 filas en lsg_development con respaldo privado y transacción. El plan aprobado coincidió con la huella revisada. Se conservaron los totales y las relaciones del catálogo. Se completaron 165 países de marcas de motos y 113 de productos. Royal Enfield pasó de IN a GB como origen histórico. También se completaron 88 segmentos, 5899 cilindradas, 5969 cantidades de cilindros y 5638 códigos de motor. El [CLI](../scripts/catalog/cli.cjs) y el [adaptador de correcciones](../scripts/catalog/enrich.cjs) registraron las diferencias en un manifiesto privado. Pasaron npm.cmd test (346 pruebas offline), typecheck, typecheck:tests, lint, build y catalog:smoke -- enriched. La API devolvió PE para Ronco y se comprobó el filtro de cilindrada de Ninja 500 NL. catalog:report y coverage confirmaron la integridad. enrich-plan devolvió cero ajustes y catalog:plan cero altas y cero conflictos. SQL detectó cero variantes huérfanas. La regresión física aislada sigue pendiente.

[Informe de cobertura](CATALOG_COVERAGE_REPORT.md) · [Fuentes y criterios](GLOBAL_MOTORCYCLE_CATALOG.md). Cambios locales sobre aa77240, sin commit ni push. Sin cambios de esquema, rutas, permisos, integración ni producción.


## Verificación de metadatos · 19 de diciembre de 2026

Se contrastaron los datos persistidos, las fuentes de país y la ficha de motor RDW. Se propusieron 279 cambios de país, 88 segmentos, 5899 cilindradas, 5969 cantidades de cilindros y 5638 códigos de motor. Pasaron 346 pruebas offline, ambos typechecks, lint, build y smoke global. La simulación propone actualizar 6339 filas de desarrollo. Falta autorización y validación posterior. En esta revisión no se escribieron datos en PostgreSQL. [Criterios y procedimiento](GLOBAL_MOTORCYCLE_CATALOG.md). Sin cambios de esquema, rutas, permisos, integración ni producción.

## Prompt 18 · 19 de diciembre de 2026

Importación autorizada y confirmada en lsg_development el 19 de diciembre de 2026. Se insertaron 18 178 filas y se preservaron las anteriores, con 1352 coincidencias y cero conflictos. SQL confirmó 335 marcas, 5502 modelos, 5214 generaciones o tipos y 6970 variantes. La nueva planificación dio cero altas y cero conflictos. Pasó el smoke global. Sigue pendiente la regresión física de 31 casos en el checkout aislado. Pasaron 343 pruebas offline, ambos typechecks, lint, build y smoke de lectura de la base inicial. Ver [catálogo internacional](GLOBAL_MOTORCYCLE_CATALOG.md), [cobertura](CATALOG_COVERAGE_REPORT.md) y [condiciones de salida](BACKEND_RELEASE_CHECKLIST.md). La sección siguiente conserva la línea base histórica.

## Prompt 17 · 19 de diciembre de 2026

4.3.7 cerrada para el commit anterior con confirmación del operador (31/31 físicas) y manifiesto archivado clean verificado localmente. [Auditoría de desarrollo](DATABASE.md), backup privado comprobado y dos aprobaciones explícitas. Cuatro permisos registrados y asignados a dos roles. La carga añadió 1045 registros sin cambiar filas existentes y la repetición en lectura no propuso más altas. Segunda copia privada legible. No se ejecutó rollback sobre el catálogo.

Se añadió almacenamiento mediado por backend, procesamiento de imágenes y guía de operación. [Pruebas actuales](handoff/TEST_RESULTS.md): 340 offline, controles estáticos, build, smoke HTTP público y autenticación administrativa real aprobados. Sin prueba remota de Storage ni despliegue. La aplicación Angular no se modificó.

## 4.3.7 · 19 de diciembre de 2026 · BLOCKED

Checkout actualizado a f3592c2 con respaldo documental y revisión local adicional. Preflight local correcto para PostgreSQL 18.4. Se corrigieron el filtro universal sobre una moto inválida y el registro de errores internos. Guard de versión exacta, 311/311 offline y 31 casos PostgreSQL preparados. [Resultados](handoff/TEST_RESULTS.md) y [procedimiento interactivo](INTEGRATION_TEST_SETUP.md). Sin cambios SQL ni resultados físicos actuales. El registro comercial de Listings requiere aprobación independiente.

## 4.3.6 · 19 de diciembre de 2026

Se corrigió el conflicto del alias by-slug con los recursos hijos, se redujeron columnas de listado y se explicitó la salida JSONB. Se agregaron seis pruebas. Ver [resultados y límites](handoff/TEST_RESULTS.md). Sin ejecución PostgreSQL ni cambios al frontend.

## 4.3.6 · Public Product API · 18 de diciembre de 2026

Implementación local de las siete operaciones GET públicas con alias de detalle, visibilidad común, DTOs, consultas por motocicleta y reglas monetarias. [Contrato Angular](FRONTEND_API_CONTRACT.md) y [ejemplos Postman](postman/Public-Products.postman_collection.json). Pasaron 303 pruebas offline, typecheck, typecheck:tests, lint, build y git diff --check. Se prepararon tres lecturas físicas con fixtures para una suite de 30, sin ejecución, cambios de permisos ni conexión a PostgreSQL. Pendientes integración Angular, Storage y autorización para la fase siguiente.

## 4.3.5 · Product Compatibilities · 18 de diciembre de 2026

Implementación administrativa de Product Compatibilities con seis operaciones, reglas de intervalos y revisión, RBAC existente y auditoría en transacción. [Contrato y Postman](API.md). Se conservan modelo y migraciones. Pasaron 251/251 offline, ambos chequeos TypeScript, lint y build. Se prepararon tres casos físicos adicionales y una [transacción de permisos](INTEGRATION_TEST_SETUP.md) para ejecutar los 27 en una ventana autorizada. No se aplicó SQL ni se inició la API pública.

## 18 de diciembre de 2026 · 4.3.4 Product Images & Attributes

Implementados servicios, Zod, HTTP administrativo, auditoría, permisos de producto y colección Postman. Selección exclusiva de imagen principal bajo bloqueo, sin promoción al desactivar o borrar. Claves de atributo normalizadas por producto, valor JSONB y visibilidad. Pasaron 204 pruebas offline y controles estáticos. Se prepararon siete pruebas físicas adicionales y la transacción de permisos de [integración](INTEGRATION_TEST_SETUP.md), sin ejecutarlas. Persisten los pendientes comerciales de 4.3.3. No se inició 4.3.5.

## 18 de diciembre de 2026 · Cierre 4.3.2.4 y Product Listings

El operador reportó 17/17 casos físicos aprobados en 4,21 s con limpieza, historial y ACL verificados. Se cierra 4.3.2.4 con las 111 pruebas offline anteriores. En 4.3.3 se incorporaron cinco endpoints, permisos separados, auditoría, control de publicación, validación monetaria exacta y una colección Postman. Regresión nueva 155/155 offline. Sin escrituras en PostgreSQL ni asignación de permisos. [Validación física pendiente](handoff/PENDING_REVIEW.md).

## 18 de diciembre de 2026 · Fase 4.3.2.4

El operador confirmó los cuatro marcadores de 9.1. Se revisaron RBAC, validación, integridad, auditoría, concurrencia y limpieza. Regresión nueva de 111 pruebas offline aprobadas y controles estáticos correctos. Pruebas reales autorizadas, pendientes de evidencia interactiva y comprobación posterior. [Estado técnico](handoff/TEST_RESULTS.md). Sin cambios funcionales ni inicio de Product Listings.

[Contexto](PROJECT_CONTEXT.md) · [Hoja de ruta](ROADMAP.md)

Mantener las entradas en orden cronológico inverso. Registrar fecha, alcance, evidencia, decisiones, limitaciones y pendientes. Distinguir pruebas ejecutadas en la entrega de resultados históricos. Evitar datos personales, credenciales y volcados de configuración.

## 2026-12-17 — Alternativa B, autorización 1

Sobre `5239cb2` se implementó el aislamiento de integración para PostgreSQL 18 en 127.0.0.1:55432. La instancia no se creó. Se reservaron roles independientes y credenciales de proceso. La CLI de integración restringe argumentos y valida las ocho migraciones. Vitest normal bloquea PostgreSQL. Se preparó el [procedimiento de Windows](INTEGRATION_TEST_SETUP.md).

La suite persistente incorpora UUID, manifiesto local, exclusión, barreras de bloqueos con PID y XID, validación directa de índices y fallo controlado después de insertar eventos. Se añadieron nueve casos físicos de marcas y categorías para un total de 17 casos sin ejecutar. Los resultados reales de persistencia, la concurrencia y el rollback siguen pendientes.

Aprobados typecheck, typecheck:tests, build, lint y 111 pruebas no persistentes en siete archivos. Se corrigieron errores de tipado en los hooks y el reconocimiento de __dirname en CommonJS. No se accedió a PostgreSQL ni se modificó .env. Pendientes las autorizaciones 2 a 4. [Archivos](handoff/LATEST_IMPLEMENTATION.md) · [Verificación](handoff/TEST_RESULTS.md).

## 2026-12-17 — 4.3.2.4, categorías, auditoría y aislamiento

Se separaron los permisos de categorías sin modificar catálogo, marcas ni identificadores. Las escrituras de marcas y categorías comparten transacción con AuditService. Las actualizaciones bloquean la fila antes de determinar la transición. Se exige Secure en producción y para SameSite=None. Se ajustaron ESLint CommonJS, la comprobación de tipos de pruebas y las configuraciones independientes de Vitest. [Archivos y decisiones](handoff/LATEST_IMPLEMENTATION.md).

Las consultas READ ONLY confirmaron `lsg-test` local en 5432 y 13 tablas en public sin coincidencias con las esperadas. No se alteró `.env`. No se aplicaron migraciones, seeders ni escrituras. La suite persistente se detiene si faltan tablas o encuentra otras desconocidas. Queda pendiente confirmar el destino y autorizar preparación y pruebas por separado.

`npm run typecheck`, `npm run typecheck:tests`, `npm run build` y `npm run lint` aprobaron. `npm test` pasó 75 de 75 en siete archivos tras corregir la categoría raíz simulada. Los ocho casos de integración solo se comprobaron estáticamente. [Resultados y límites](handoff/TEST_RESULTS.md). No se inició 4.3.3.

## 2026-12-17 — 4.3.2.4, seguridad de catálogo e identificadores

- El PATCH general de productos rechaza `isActive`. En `/status`, activar o reactivar requiere `products.update` y desactivar requiere `products.delete`, igual que DELETE. Las altas mantienen `products.create`. Desactivar una marca o categoría con productos activos devuelve 409.
- Escrituras de catálogo serializables, con bloqueos de producto y referencias. Auditoría transaccional en catálogo e identificadores mediante [AuditService](../src/modules/audit/audit.service.ts). Se identifican sustituciones de principal. El middleware devuelve 413 para cuerpos excesivos y 409 para conflictos de serialización o interbloqueos.
- Consulta de metadatos locales READ ONLY con rollback. Confirmados índices únicos de SKU, SKU en mayúsculas, slug, identificador normalizado por producto y tipo, y principal parcial por producto y tipo. FK validadas de marca y categoría con borrado restringido y de identificador a producto con cascada. Sin migración ni cambios de datos.
- `npm run typecheck`, `npm run build` y comprobación TypeScript independiente de [la nueva suite](../tests/product.security.test.ts) aprobados. Vitest pasó 49 de 49 en seis archivos, 23 pruebas nuevas. Se usaron JWT y router reales con sesiones, permisos y persistencia simulados. Se comprobó la invocación de rollback, no su efecto físico en PostgreSQL. La primera ejecución detectó un usuario simulado mal inicializado que se corrigió.
- `git diff --check` sin errores. `npm run lint` conserva los diez errores previos en `src/config/sequelize.cjs`. Fase abierta. No se inició Product Listings.

## 2026-12-17 — Documentación de la fase 4.3.2.4

Se creó la colección de siete documentos en `docs/` y se aclararon en [AGENTS.md](../AGENTS.md) el registro de modelos, el destino de pruebas, las diferencias de integración y la guía de mantenimiento. Se contrastaron rutas, esquemas, asociaciones, permisos y configuración con el código. No se cerró ninguna fase.

Se verificaron los 134 enlaces locales de los siete documentos y la lectura en UTF-8. No se modificaron fuentes, dependencias, migraciones ni datos. No se repitieron la compilación, las pruebas de aplicación ni las consultas de PostgreSQL en esta entrega. Los resultados siguientes corresponden a la auditoría anterior.

## 2026-12-17 — Auditoría técnica tras la restauración local

**Entorno observado.** Node.js 24.19.0, TypeScript 5.9.3, Express 5.3.0, Sequelize 6.37.8 y Zod 4.6.7. El inventario local de dependencias directas terminó sin errores. No se ejecutó una auditoría externa de vulnerabilidades.

| Comprobación | Resultado observado |
|---|---|
| `npm run typecheck` | Código de salida 0. No incluye tests |
| `npm run build` | Código de salida 0 con destino temporal |
| `npm run lint` | 10 errores de CommonJS y variables de Node en [sequelize.cjs](../src/config/sequelize.cjs) |
| `npm test` | 26 de 26 en cinco archivos. La primera ejecución bloqueó conexiones locales de Supertest. La repetición autorizada pasó con PostgreSQL aislado |
| Registro Sequelize | 19 modelos inicializados. Sin columnas ausentes ni diferencias de longitud en las comprobaciones efectuadas |
| Desarrollo local, solo lectura | 8 migraciones y 7 seeders registrados, nueve índices con prefijo `uq_` observados y revisión de permisos de cuatro roles |
| Integridad observada | Cero productos activos con marca o categoría inactiva en la consulta realizada. No demuestra protección ante cambios futuros |

Distribución de pruebas: [autenticación](../tests/auth.test.ts) 6, [salud](../tests/health.test.ts) 2, [rutas de motocicletas](../tests/motorcycle.routes.test.ts) 5, [validación de motocicletas](../tests/motorcycle.schema.test.ts) 9 y [tokens](../tests/token.test.ts) 4. Ninguna suite específica de productos.

Se reprodujeron en memoria dos diferencias. Al reactivar con una marca simulada inactiva, el PATCH general omitió comprobarla mientras que el método de cambio de estado rechazó la operación. El middleware convirtió un error simulado de tamaño 413 en 500. Estas pruebas aisladas no equivalen a solicitudes con persistencia real.

La consulta de restauración usó una transacción de solo lectura terminada con rollback. No se aplicaron migraciones ni seeders. No se verificaron exhaustivamente todas las restricciones, el comportamiento bajo carga ni una instalación de producción. La decisión fue mantener la fase 4.3.2.4 abierta y proponer el [plan de trabajo](ROADMAP.md).
