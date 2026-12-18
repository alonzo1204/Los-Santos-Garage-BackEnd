# Hoja de ruta

[Contexto](PROJECT_CONTEXT.md) · [Historial](DEVELOPMENT_LOG.md) · [Riesgos](SECURITY.md)

**Fase vigente: 4.3.2.4 — Integration & Security, en progreso.** La presencia de código es evidencia de implementación parcial o funcional, no de aceptación integral. La numeración de fases procede de [AGENTS.md](../AGENTS.md).

## Estado del repositorio

| Área o fase | Evidencia disponible | Trabajo pendiente |
|---|---|---|
| Infraestructura | [Arranque](../src/server.ts), configuración y salud | Verificar todos los modelos en pruebas |
| Autenticación y autorización | [Sesiones](../src/modules/auth/auth.service.ts), JWT y permisos | Pruebas persistentes de sesión, revocación y roles parciales |
| Motorcycle Catalog | [Routers y servicios](../src/modules/motorcycles), pruebas de esquemas y rutas | Probar integridad con padres y segmentos inactivos |
| Modelos y asociaciones de productos | [Ocho modelos](../src/database/models/product.models.ts) y [relaciones](../src/database/models/product.associations.ts) | Validar consultas y restricciones con integración real |
| Product Brands y Categories | [Marcas](../src/modules/products/brands) y [categorías](../src/modules/products/categories) con CRUD parcial y árbol | Verificar rollback y dependencias bajo concurrencia real |
| Product Catalog | [Servicio administrativo](../src/modules/products/catalog/product.service.ts) con estado separado, validación de padres, transacciones y auditoría | Verificar carreras reales y rollback persistente |
| Product Identifiers | [Servicio transaccional](../src/modules/products/identifiers/product-identifier.service.ts) con auditoría y seguimiento del principal desplazado | Verificar concurrencia real sin promover otro principal al borrar |
| 4.3.2.4 | Integración y seguridad en curso | Criterios siguientes |
| 4.3.3 Product Listings | Modelo, tabla y [esquema](../src/modules/products/listings/product-listing.schema.ts) | Servicio, controlador, rutas y pruebas comerciales pendientes |
| 4.3.4 Product Images and Attributes | Modelos, tablas y esquemas de [imágenes](../src/modules/products/images) y [atributos](../src/modules/products/attributes) | Operaciones HTTP e integración pendientes |
| 4.3.5 Product Compatibilities | Modelo, tabla y [esquema](../src/modules/products/compatibilities/product-compatibility.schema.ts) | Gestión y pruebas de compatibilidad pendientes |
| 4.3.6 Public Product API | El [router](../src/routes/index.ts) solo monta productos administrativos | Diseñar respuesta pública sin campos internos y reglas de visibilidad |
| 4.3.7 Final Integration and Security | Pendiente de las funciones anteriores | Verificar recorrido completo y seguridad final |

## Plan propuesto para 4.3.2.4

**18 de diciembre de 2026.** Infraestructura, migraciones y permisos completados según los resultados 9.1 del operador. Regresión de 111 pruebas offline, typecheck, typecheck:tests, lint y build aprobados. El cierre requiere 17 casos físicos aprobados y confirmación de limpieza e invariantes posteriores. Ver [procedimiento](handoff/PENDING_REVIEW.md).

Para 4.3.3 conservar el modelo y esquema de Product Listings, separar los permisos comerciales y definir contratos de precio, moneda, disponibilidad y publicación antes de implementar. Pendiente de cierre 4.3.2.4 y autorización.

- [x] **4.3.2.4.1 — Entorno.** Lint CommonJS, nombre de pruebas, controles de destino y tipos de tests implementados. La disponibilidad de la base se valida por separado.
- [x] **4.3.2.4.2 — RBAC.** Separar permisos de categorías, acordar la política de desactivación y probar combinaciones parciales (LSG-003, 007).
- [ ] **4.3.2.4.3 — Integridad.** Unificar transiciones de estado y proteger marcas, categorías y productos con transacciones y orden de bloqueo coherente (LSG-001, 004, 006).
- [ ] **4.3.2.4.4 — Auditoría.** Cuatro submódulos cubiertos en pruebas simuladas. Falta observar el rollback real.
- [ ] **4.3.2.4.5 — Validación y errores.** Cubrir 413, sanitización, cookies y duplicación de esquemas y slugs (LSG-009, 013, 014, 015).
- [ ] **4.3.2.4.6 — Pruebas de productos.** Cubrir Zod, rutas, roles, errores, pertenencia de códigos y auditoría (LSG-005).
- [ ] **4.3.2.4.7 — Integración PostgreSQL.** Obtener autorizaciones por etapa. Verificar en 127.0.0.1:55432 el esquema, permisos mínimos, unicidad, concurrencia de sesiones independientes, rollback, cambios de padre y limpieza selectiva. Conservar el manifiesto ante interrupciones.
- [ ] **4.3.2.4.8 — Revisión final.** Revisar diff, contratos, permisos y documentación. Registrar resultados actuales de typecheck, build, lint y tests. Cerrar solo con evidencia de los criterios anteriores.

## Decisiones pendientes y deuda técnica

- Seguimiento no bloqueante: probar la redacción de errores anidados de Sequelize en el logger. No se observó exposición en esta corrida. El aislamiento local depende de un operador de confianza.

- Se adoptó el rechazo con 409 al desactivar marcas o categorías con productos activos. Verificar esta política bajo concurrencia real.
- Se permite cero o un principal por producto y tipo. Eliminar el principal no promueve otro automáticamente.
- Evaluar el costo de materializar IDs al buscar identificadores, la comprobación de modelos al arrancar y las colisiones de slugs truncados (LSG-012, 016, 017).
- Revisar el [README](../README.md) y el [volcado histórico](../phase-4.3.2-review.txt). AGENTS.md ya está bajo seguimiento de Git.

**Paso a 4.3.3.** La recomendación de arquitectura es resolver los riesgos de permisos, integridad y auditoría, aprobar las verificaciones automatizadas y documentar las excepciones antes de implementar publicación comercial. Las fases futuras de inventario, proveedores, compras y órdenes de trabajo aún no tienen aquí un calendario aprobado.
