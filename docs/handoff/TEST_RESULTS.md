# Evidencia de solo lectura · 17 de diciembre de 2026

**Referencia:** `c5b32f3`, PostgreSQL 18.4, conexión local por ::1, puerto 5432, rol efectivo `lsg_app`. Se usaron clientes pg con modo de solo lectura predeterminado, transacciones REPEATABLE READ READ ONLY y comprobación de `transaction_read_only=on`, base, dirección y puerto. Las consultas de catálogo y los historiales técnicos de desarrollo terminaron con ROLLBACK. No se consultaron filas de negocio ni se elevaron privilegios de PostgreSQL.

## Clúster y permisos

Ambas bases LSG usan UTF8, proveedor libc (c), LC_COLLATE y LC_CTYPE `Spanish_Peru.1252`. Se propone reproducir estos valores para las comprobaciones de SKU y texto en Windows.

| Base según pg_database | Propietario | CONNECT / CREATE / TEMP de lsg_app | Conexiones habilitadas |
|---|---|---|---|
| lsg_development | lsg_app | Sí / Sí / Sí | Sí |
| lsg-test | lsg_app | Sí / Sí / Sí | Sí |
| postgres | postgres | Sí / No / Sí | Sí |
| template0 | postgres | Sí / No / No | No |
| template1 | postgres | Sí / No / Sí | Sí |

No existen `lsg_test` ni `lsg_integration_test` en este clúster. Los tres nombres de rol propuestos para el entorno separado tampoco existen aquí. Los privilegios de base no demuestran acceso de red ni autenticación en otros destinos. Las ACL de ambas bases LSG conceden CONNECT y TEMP a PUBLIC.

`lsg_app` hereda permisos, sin SUPERUSER, CREATEDB, CREATEROLE ni BYPASSRLS. En `lsg-test` tiene la pertenencia implícita a `pg_database_owner`. Puede crear objetos en public, lo que hace peligrosa una migración aun cuando las tablas existentes no sean visibles.

| Esquema de lsg-test | Propietario | USAGE / CREATE de lsg_app |
|---|---|---|
| public | pg_database_owner | Sí / Sí |
| pg_catalog | postgres | Sí / No |
| information_schema | postgres | Sí / No |
| pg_toast | postgres | No / No |

## Inventario de lsg-test

Nombres exactos sensibles a mayúsculas. `pg_class.reltuples` y `pg_stat_all_tables.n_live_tup` coincidieron en el momento consultado. Son estimaciones que pueden estar desactualizadas, no conteos exactos ni prueba del contenido actual.

| Esquema | Nombre | Tipo | Propietario | Filas estimadas |
|---|---|---|---|---:|
| public | Admins | ordinaria (r) | postgres | 3 |
| public | Clients | ordinaria (r) | postgres | 4 548 |
| public | DuplicationEventAudit | ordinaria (r) | postgres | 140 |
| public | EmailVerifications | ordinaria (r) | postgres | 1 611 |
| public | EntryPasses | ordinaria (r) | postgres | 1 729 |
| public | Events | ordinaria (r) | postgres | 33 |
| public | Plans | ordinaria (r) | postgres | 4 |
| public | Products | ordinaria (r) | postgres | 26 |
| public | RaffleNumbers | ordinaria (r) | postgres | 83 886 |
| public | SequelizeMeta | ordinaria (r) | postgres | 23 |
| public | Subscriptions | ordinaria (r) | postgres | 695 |
| public | Users | ordinaria (r) | postgres | 21 468 |
| public | Vehicles | ordinaria (r) | postgres | 218 |

**Total estimado: 114 384.** No se intentó contar directamente ni leer el historial ajeno. La tabla `"SequelizeMeta"` no equivale a `sequelize_meta`. Sus 23 filas estimadas no acreditan 23 migraciones aplicadas.

### Por qué information_schema.tables no las muestra

Se leyó la definición instalada con `pg_get_viewdef`. La vista filtra por acceso al rol propietario, privilegios de tabla o privilegios efectivos de columna. En las 13 tablas, `pg_has_role(relowner,'USAGE')`, `has_table_privilege` para los privilegios de la vista y `has_any_column_privilege` dieron falso. Tampoco hay MAINTAIN y RLS está desactivada. Ser propietario de la base no concede propiedad de las tablas de otro rol. `pg_class` sí expone sus metadatos. La causa es el filtro de autorización de la vista, no una base vacía. Ver [documentación de la vista](https://www.postgresql.org/docs/18/infoschema-tables.html).

## Contraste con el repositorio

Se extrajeron los nombres físicos de los [19 modelos](../../src/database/models) y los nombres de los archivos de [migraciones](../../migrations) y [seeders](../../seeders). Correspondencia por sufijo de migración, en orden:

| Migración | Tablas esperadas |
|---|---|
| create-roles | roles |
| create-users | users |
| create-permissions | permissions |
| create-role-permissions | role_permissions |
| create-auth-sessions | auth_sessions |
| create-audit-logs | audit_logs |
| create-motorcycle-catalog | motorcycle_brands, motorcycle_segments, motorcycle_models, motorcycle_generations, motorcycle_variants |
| create-product-management | product_brands, categories, products, product_identifiers, product_listings, product_images, product_attributes, product_compatibilities |

| Métrica de public, incluidos historiales | lsg_development | lsg-test |
|---|---:|---:|
| Tablas de modelos exactas | 19/19 | 0/19 |
| sequelize_meta / sequelize_data | 8/8 y 7/7 nombres esperados | Ambos ausentes |
| Índices / únicos | 61 / 41 | 41 / 24 |
| Índices inválidos o no listos | 0 | 0 |
| PK / FK / UNIQUE / CHECK / NOT NULL | 21 / 18 / 16 / 28 / 146 | 13 / 6 / 7 / 4 / 120 |
| Restricciones sin validar | 0 | 0 |
| Tablas con SELECT de lsg_app | 21 | 0 |

En desarrollo se comprobaron `products_sku_key`, `products_slug_key`, `uq_products_sku_ci` sobre upper(sku), `uq_product_identifier` sobre producto, tipo y valor normalizado y `uq_product_primary_identifier` parcial para is_primary. Ninguno existe en `lsg-test`. En desarrollo las referencias de producto a marca y categoría restringen el borrado. Los identificadores dependen del producto con cascada. Las seis FK de `lsg-test` enlazan EntryPasses con Events, RaffleNumbers con Events y Users, Subscriptions con Clients y Plans, y Users con Events. La estructura es ajena al contrato actual de LSG. No se atribuye a un proyecto concreto. Este contraste no certifica equivalencia completa columna por columna ni reconstruye el historial de otra aplicación.

## Validaciones de esta entrega

Se verificó HEAD, se leyó el código y se compararon metadatos. No se ejecutaron build, lint, Vitest, CLI, migraciones ni seeders. Las 75 pruebas no persistentes aprobadas pertenecen a la [entrega anterior](../DEVELOPMENT_LOG.md). Los ocho casos persistentes siguen sin ejecución. [Plan de revisión](PENDING_REVIEW.md).
