# Hoja de ruta

## Clasificación y equipamiento · 21 de diciembre de 2026

En lsg_development se completaron 6408 filas y se añadió Moped en una transacción autorizada con respaldo privado legible. SQL confirmó país en 258/335 marcas de motos y 118/119 de productos, segmento en 2809/5502 modelos y transmisión en 3573/6970 variantes. ABS figura en 125 como presente y en 2 como ausente. Se mantienen 5214 generaciones y 6970 variantes.

Quedan 77 marcas de motos y una de productos sin país, 2693 modelos sin segmento y 3397 variantes sin transmisión. Revisar Vortex por posible confusión con Vortex Racing. Contrastar las familias editoriales y las 6843 variantes sin información de ABS con fichas por mercado y versión. La omisión de ABS no implica ausencia. No deducir compatibilidad comercial.

[Cobertura SQL](CATALOG_COVERAGE_REPORT.md). Trabajo local sin commit ni push. Sin cambios de esquema, API, permisos, integración ni producción. Los apartados siguientes son históricos.

## Corrección de catálogo · 21 de diciembre de 2026

Se actualizaron 6339 filas en lsg_development con respaldo privado y transacción. El plan aprobado coincidió con la huella revisada. Se conservaron los totales y las relaciones del catálogo. Faltan 97 países de marcas de motos, 5 de productos y 5412 segmentos. Quedan 78 cilindradas y 8 cantidades de cilindros sin verificar en variantes de gasolina. Solo 5 variantes tienen dato de ABS. Revisar por separado los posibles alias y las etiquetas de construcción propia. No inferir especificaciones.

[Informe de cobertura](CATALOG_COVERAGE_REPORT.md) · [Fuentes y criterios](GLOBAL_MOTORCYCLE_CATALOG.md). Cambios locales sobre aa77240, sin commit ni push. Sin cambios de esquema, rutas, permisos, integración ni producción.


## Verificación de metadatos · 19 de diciembre de 2026

Priorizar las marcas sin evidencia de origen, los segmentos y la identificación de denominaciones ambiguas antes de declarar completo el catálogo. La simulación propone actualizar 6339 filas de desarrollo. Falta autorización y validación posterior. En esta revisión no se escribieron datos en PostgreSQL. [Criterios y procedimiento](GLOBAL_MOTORCYCLE_CATALOG.md). Sin cambios de esquema, rutas, permisos, integración ni producción.

## Prompt 18 · 19 de diciembre de 2026

Importación autorizada y confirmada en lsg_development el 19 de diciembre de 2026. Se insertaron 18 178 filas y se preservaron las anteriores, con 1352 coincidencias y cero conflictos. SQL confirmó 335 marcas, 5502 modelos, 5214 generaciones o tipos y 6970 variantes. La nueva planificación dio cero altas y cero conflictos. Pasó el smoke global. Sigue pendiente la regresión física de 31 casos en el checkout aislado. Pasaron 343 pruebas offline, ambos typechecks, lint, build y smoke de lectura de la base inicial. Ver [catálogo internacional](GLOBAL_MOTORCYCLE_CATALOG.md), [cobertura](CATALOG_COVERAGE_REPORT.md) y [condiciones de salida](BACKEND_RELEASE_CHECKLIST.md). La sección siguiente conserva la línea base histórica.

[Contexto](PROJECT_CONTEXT.md) · [Historial](DEVELOPMENT_LOG.md) · [Riesgos](SECURITY.md)

**4.3.7 COMPLETED · línea base del Prompt 16.** [Demo de desarrollo](DEMO_PRESENTATION.md) poblada. [Activación externa y despliegue](PRODUCTION_DEPLOYMENT.md) pendientes.

## Estado del repositorio

| Área o fase | Evidencia disponible | Trabajo pendiente |
|---|---|---|
| Infraestructura | [Arranque](../src/server.ts), configuración y salud | Verificar todos los modelos en pruebas |
| Autenticación y autorización | [Sesiones](../src/modules/auth/auth.service.ts), JWT y permisos | Pruebas persistentes de sesión, revocación y roles parciales |
| Motorcycle Catalog | [Routers y servicios](../src/modules/motorcycles), pruebas de esquemas y rutas | Probar integridad con padres y segmentos inactivos |
| Modelos y asociaciones de productos | [Ocho modelos](../src/database/models/product.models.ts) y [relaciones](../src/database/models/product.associations.ts) | Validar consultas y restricciones con integración real |
| Product Brands y Categories | [Marcas](../src/modules/products/brands) y [categorías](../src/modules/products/categories) con CRUD parcial y árbol | Mantener cobertura física de rollback y dependencias aprobada en 4.3.2.4 |
| Product Catalog | [Servicio administrativo](../src/modules/products/catalog/product.service.ts) con estado separado, validación de padres, transacciones y auditoría | Verificar carrera nueva de desactivación frente a publicación |
| Product Identifiers | [Servicio transaccional](../src/modules/products/identifiers/product-identifier.service.ts) con auditoría y seguimiento del principal desplazado | Mantener la regresión de concurrencia y borrado de principal |
| 4.3.2.4 | COMPLETED · 128 pruebas entre dos ejecuciones | Mantener la regresión |
| 4.3.3 Product Listings | [Servicio](../src/modules/products/listings/product-listing.service.ts), [HTTP](API.md) y 44 casos nuevos | Revisar política por entorno antes de producción |
| 4.3.4 Product Images and Attributes | [Imágenes](../src/modules/products/images), [atributos](../src/modules/products/attributes) y 48 pruebas offline | Validar adaptador de almacenamiento en staging |
| 4.3.5 Product Compatibilities | [API administrativa](API.md), RBAC, auditoría y regresión offline | Ampliar evidencia por mercado y versión |
| 4.3.6 Public Product API | [Contrato Angular](FRONTEND_API_CONTRACT.md), siete operaciones y alias de detalle | Consumo Angular y configuración de despliegue |
| 4.3.7 Final Integration and Security | COMPLETED. Operador confirma Inspect, Permissions y Tests con 31/31. Manifiesto archivado clean comprobado | Revalidar próximas revisiones por separado |

## Cierre de 4.3.2.4 y avance de 4.3.3

**18 de diciembre de 2026.** Se cierra Integration & Security con 111 pruebas offline y 17/17 físicas en un archivo (4,21 s) reportadas por el operador, con PASS_CLEAN, PASS_HISTORY y PASS_SCHEMA_ACL. Se verificaron typecheck, typecheck:tests, lint y build. No extrapolar esa corrida a listings.

La suite offline pasó 155 pruebas, incluidas 44 nuevas de listings. La [revisión pendiente](handoff/PENDING_REVIEW.md) detalla el mínimo para probar las escrituras comerciales y la carrera entre publicación y desactivación. No se ejecutaron seeders ni se ampliaron privilegios.

## Decisiones pendientes y deuda técnica

- Seguimiento no bloqueante: probar la redacción de errores anidados de Sequelize en el logger. No se observó exposición en esta corrida. El aislamiento local depende de un operador de confianza.

- Se adoptó el rechazo con 409 al desactivar marcas o categorías con productos activos. Incluida en la suite física reportada de 4.3.2.4.
- Se permite cero o un principal por producto y tipo. Eliminar el principal no promueve otro automáticamente.
- Evaluar el costo de materializar IDs al buscar identificadores, la comprobación de modelos al arrancar y las colisiones de slugs truncados (LSG-012, 016, 017).
- Revisar el [README](../README.md) y el [volcado histórico](../phase-4.3.2-review.txt). AGENTS.md ya está bajo seguimiento de Git.

**18 de diciembre de 2026 · 4.3.4.** 204 pruebas offline aprobadas. Se conservan los 17 casos físicos y se prepararon siete casos conjuntos. Pendientes aprobación de permisos mínimos, sincronización del clon y ejecución de los 24. Ver [handoff](handoff/PENDING_REVIEW.md).

**4.3.5 · 18 de diciembre de 2026.** 251 pruebas offline aprobadas. Revisar [permisos y ejecución conjunta](INTEGRATION_TEST_SETUP.md) y validar limpieza antes del cierre físico. Firebase sigue pendiente. En esta revisión se propuso el contrato público.

**4.3.6 · 18 de diciembre de 2026.** 303 pruebas offline aprobadas. La suite física conserva los 27 casos y suma tres. Solicitar una ventana conjunta conforme a la [guía](INTEGRATION_TEST_SETUP.md). La fase 4.3.7 no ha comenzado.

**4.3.6 · 19 de diciembre de 2026.** Revisión final del enrutamiento y la proyección SQL. 309/309 pruebas offline aprobadas. Pendiente la ejecución conjunta de 30 casos en PostgreSQL. Véase el [informe de verificación](handoff/TEST_RESULTS.md).

**19 de diciembre de 2026 · 4.3.7 BLOCKED.** Base f3592c2 con correcciones locales. Ejecutar primero Inspect. Solicitar aprobaciones de ACL y pruebas antes de las fases correspondientes. La activación comercial requiere autorización aparte. Siguiente bloque sin iniciar: Storage seguro, CORS de producción, WhatsApp, variables y Railway, Angular y smoke tests.

**19 de diciembre de 2026 · Prompt 17.** El cierre de la línea base suma 311 offline y 31 físicas reportadas. Se verificó el archivo de limpieza local. En la nueva revisión pasaron 340 offline y los smoke tests de desarrollo. [Importación](CATALOG_DATA_IMPORT.md) completada con 1045 altas y permisos comerciales asignados. Pendientes credenciales y prueba de [Storage](FIREBASE_STORAGE_SETUP.md), ampliación documental de modelos, Angular real, WhatsApp y despliegue autorizado. No se ha puesto en producción.
