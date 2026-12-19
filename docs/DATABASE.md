# PostgreSQL y Sequelize

[Arquitectura](ARCHITECTURE.md) · [Restricciones operativas](../AGENTS.md) · [Evidencia de restauración](DEVELOPMENT_LOG.md)

## Configuración y seguridad operativa

**Alternativa B aprobada para implementación.** Desarrollo continúa en `lsg_development` por 5432. No usar `lsg-test`. El diagnóstico del 17 de diciembre de 2026 detectó 13 tablas de otro propietario con estadísticas positivas y cero coincidencias exactas con los modelos de LSG. El nombre con guion bajo `lsg_test` tampoco es un destino válido.

El único destino de integración permitido es `lsg_integration_test` en 127.0.0.1:55432, clúster independiente PostgreSQL 18. `lsg_disabled` queda reservado como destino inexistente. Instancia aprovisionada. El propietario confirmó la ejecución de integración de 31 casos. Seguir la [guía de aprovisionamiento](INTEGRATION_TEST_SETUP.md) con autorizaciones independientes.

[La política](../src/config/test-target.cjs) y [el inventario](../src/config/test-schema.cjs) verifican conexión, propietario, privilegios, tablas, historial y restricciones críticas. El migrador acepta solo un prefijo coherente de las ocho migraciones. El runner exige todas, sin sequelize_data ni seeders y con las 19 tablas de negocio vacías. Los historiales de desarrollo descritos más abajo no se copian.

[Vitest normal](../vitest.config.mts) no usa PostgreSQL. La [suite física](../tests/integration/products.postgres.test.ts) obtiene un bloqueo consultivo y utiliza un [manifiesto local](../tests/integration/fixtures.ts). Si se interrumpe, conservar el manifiesto y revisar antes de volver a ejecutar. Ninguna limpieza de registros desconocidos está autorizada.

- No modificar producción. No usar sincronización con `force` o `alter`. No eliminar ni truncar bases sin aprobación.
- Inspeccionar índices y restricciones antes de diseñar migraciones versionadas. Pedir autorización antes de aplicar migraciones, ejecutar seeders o modificar datos persistentes. No ejecutar migraciones destructivas automáticamente.
- La CLI registra migraciones en `sequelize_meta` y seeders en `sequelize_data`. Un historial registrado no demuestra que el esquema y cada fila permanezcan intactos. No repetir cargas como método de diagnóstico.

## Inventario de 19 modelos

Los nombres de la aplicación usan camelCase y las columnas se mapean a snake_case. Consultar [registro general](../src/database/models/index.ts), [registro de productos](../src/database/models/product.models.ts) y [asociaciones de productos](../src/database/models/product.associations.ts).

| Modelo | Tabla | Relación o responsabilidad |
|---|---|---|
| Role | `roles` | Un rol tiene muchos usuarios y muchos permisos mediante RolePermission |
| User | `users` | `roleId` apunta a Role. Tiene sesiones y eventos |
| Permission | `permissions` | Código de autorización asignable a roles |
| RolePermission | `role_permissions` | Une `roleId` con `permissionId` |
| AuthSession | `auth_sessions` | Pertenece a User por `userId`. Guarda hash de renovación, expiración y revocación |
| AuditLog | `audit_logs` | Actor opcional por `userId`, acción, entidad y contexto |
| MotorcycleBrand | `motorcycle_brands` | Una marca agrupa modelos |
| MotorcycleSegment | `motorcycle_segments` | Un segmento agrupa modelos |
| MotorcycleModel | `motorcycle_models` | `brandId` y `segmentId` opcional |
| MotorcycleGeneration | `motorcycle_generations` | `modelId` apunta a MotorcycleModel, alias `motorcycleModel` |
| MotorcycleVariant | `motorcycle_variants` | `generationId` apunta a MotorcycleGeneration |
| ProductBrand | `product_brands` | Marca independiente de MotorcycleBrand |
| Category | `categories` | Jerarquía por `parentId` nullable, alias `parent` y `children` |
| Product | `products` | `categoryId` obligatorio, `brandId` opcional y SKU técnico |
| ProductIdentifier | `product_identifiers` | Muchos por `productId`, agrupados por tipo |
| ProductListing | `product_listings` | Cero o uno por producto mediante `productId` único |
| ProductImage | `product_images` | Muchas por producto |
| ProductCompatibility | `product_compatibilities` | Une `productId` y `variantId` con rango de años |
| ProductAttribute | `product_attributes` | Especificaciones por producto y clave |

## Garantías y límites

La [migración de motocicletas](../migrations/20261126200734-create-motorcycle-catalog.js) define índices de identidad de modelos, generaciones y variantes. La [migración de productos](../migrations/20261127121444-create-product-management.js) concentra las ocho tablas del dominio, sus claves foráneas, restricciones CHECK e índices.

| Regla | Implementación |
|---|---|
| SKU y slug únicos | `products_sku_key` y `products_slug_key` protegen cada columna. `uq_products_sku_ci` también impone unicidad para `upper(sku)` |
| Código único dentro de producto y tipo | `uq_product_identifier` sobre producto, tipo y valor normalizado. [La normalización](../src/modules/products/shared/product.utils.ts) elimina espacios y guiones y convierte a mayúsculas |
| Principal por tipo | `uq_product_primary_identifier` admite como máximo uno por producto y tipo. Permite cero |
| Imagen principal | El índice parcial `uq_product_primary_image` admite como máximo una imagen marcada simultáneamente como activa y principal por producto |
| Compatibilidad | `uq_product_fitment` combina producto, variante, año inicial y año final con `COALESCE(year_to, 9999)`. No impide todos los intervalos solapados |
| Atributos | `uq_product_attribute_key` protege la combinación de producto y clave |
| Jerarquía | CHECK impide autorreferencia directa. El [servicio de categorías](../src/modules/products/categories/category.service.ts) recorre ancestros para detectar ciclos más largos |
| Estado de referencias | Las FK de marca y categoría usan ON DELETE RESTRICT. Los servicios validan activación y rechazan desactivar padres con productos activos. La corrida del operador incluyó concurrencia |

La migración define borrado en cascada desde producto hacia identificadores, imágenes, compatibilidades y atributos. La referencia de listing utiliza la restricción predeterminada de la función de claves foráneas. La API de productos desactiva el registro y no ejecuta esas cascadas. El [servicio de identificadores](../src/modules/products/identifiers/product-identifier.service.ts) sí elimina físicamente códigos y bloquea el producto dentro de la transacción.

## Historial y datos iniciales

Las [ocho migraciones](../migrations) crean roles, usuarios, permisos, asignaciones, sesiones, auditoría, motocicletas y productos. Los [siete seeders históricos](../seeders) cargan roles, permisos, asignaciones, segmentos y marcas de motocicletas, categorías y marcas de productos. Usan transacciones y `ON CONFLICT DO NOTHING`. Un conflicto omite la inserción y no actualiza automáticamente la fila existente. Para cambiar datos desplegados preparar un cambio versionado y autorizado.

La fase 4.3.3 reutiliza product_listings sin DDL. El [octavo seeder](../seeders/20261218120000-listing-permissions.js) registra cuatro permisos comerciales adicionales de forma idempotente. El Prompt 17 aplicó el registro equivalente y asignaciones autorizadas sin ejecutar el seeder.

## Auditoría de desarrollo · 19 de diciembre de 2026

Destino 127.0.0.1:5432/lsg_development verificado en solo lectura. PostgreSQL 18.4, public, ocho nombres exactos en sequelize_meta, siete entradas en sequelize_data. El trabajo comercial estuvo separado de la integración. [Procedimiento y fuentes](CATALOG_DATA_IMPORT.md).

| Tabla | Antes | Altas de catálogo | Después |
|---|---:|---:|---:|
| motorcycle_brands | 80 | 4 | 84 |
| motorcycle_segments | 25 | 1 | 26 |
| motorcycle_models | 1 | 373 | 374 |
| motorcycle_generations | 1 | 1 | 2 |
| motorcycle_variants | 2 | 3 | 5 |
| product_brands | 114 | 5 | 119 |
| categories | 87 | 0 | 87 |
| products | 1 | 109 | 110 |
| product_identifiers | 4 | 1 | 5 |
| product_listings | 0 | 109 | 109 |
| product_images | 0 | 218 | 218 |
| product_attributes | 0 | 218 | 218 |
| product_compatibilities | 0 | 3 | 3 |

Al inicio había 4 roles, 38 permisos, 97 vínculos, 1 usuario, 27 sesiones y 34 auditorías. La operación de autorización separada añadió 4 permisos y 8 vínculos. Las cifras iniciales de sesiones y auditoría preceden al smoke de login. Sin cambios de esquema. Backup inicial y posterior de desarrollo en ubicación privada del operador, ambos legibles. El manifiesto externo conserva 1045 claves y sus versiones. No guardar dumps, perfiles o manifiestos privados en Git.

| Tabla | Antes | Después del smoke |
|---|---:|---:|
| roles | 4 | 4 |
| permissions | 38 | 42 |
| role_permissions | 97 | 105 |
| users | 1 | 1 |
| auth_sessions | 27 | 28 |
| audit_logs | 34 | 36 |
| sequelize_meta | 8 | 8 |
| sequelize_data | 7 | 7 |

El conteo de sesiones incluye las revocadas. El incremento de una sesión y dos entradas de auditoría coincide con el login y logout de comprobación.
