# PostgreSQL y Sequelize

[Arquitectura](ARCHITECTURE.md) · [Restricciones operativas](../AGENTS.md) · [Evidencia de restauración](DEVELOPMENT_LOG.md)

## Configuración y seguridad operativa

[La aplicación](../src/config/database.ts) selecciona `DB_TEST_NAME` en modo test. [env.ts](../src/config/env.ts), [la CLI](../src/config/sequelize.cjs) y [.env.example](../.env.example) usan `lsg-test` por defecto. El 17 de diciembre se confirmó por SELECT la existencia de `lsg-test` en localhost:5432 (dirección ::1), no de `lsg_test`. La configuración efectiva previa no coincide y no se modificó `.env`.

**Bloqueo actual.** En `lsg-test.public`, `information_schema.tables` no mostró tablas visibles. `pg_class` contó 13 tablas ordinarias o particionadas y una consulta por los 19 nombres de modelos y los dos historiales no halló coincidencias. No considerar la base vacía. Confirmar propietario y finalidad antes de cualquier intervención. No eliminar tablas ni aplicar migraciones sobre este estado.

`npm test` excluye integración y anula la habilitación de conexiones. El [control compartido](../src/config/test-target.cjs) exige modo test, habilitación expresa, base de aplicación definida y distinta, nombre exacto, host local y puerto 5432. Comprueba en cada conexión física `current_database()`, `current_schema()`, dirección de bucle local y puerto. Ante discrepancia se cierra la conexión. La [suite persistente](../tests/integration/products.postgres.test.ts) comprueba además las 19 tablas y rechaza tablas desconocidas antes de crear datos.

Solo tras confirmar aislamiento y obtener aprobación específica, la [configuración de integración](../vitest.postgres.config.mts) requiere `NODE_ENV=test`, `DB_TEST_NAME=lsg-test` y `LSG_ALLOW_TEST_DB=lsg-test` limitados al proceso de `npm run test:postgres`. No guardar la habilitación en archivos de entorno. La suite no migra ni siembra. Requiere el esquema preparado por separado y realiza escrituras y limpieza acotada. La CLI de pruebas requiere también el entorno test y la habilitación expresa. No usar URL alternativa ni cambiar a desarrollo para sortear un rechazo.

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
| Estado de referencias | Las FK de marca y categoría usan ON DELETE RESTRICT. Los servicios validan activación y rechazan desactivar padres con productos activos. Falta comprobar concurrencia real |

La migración define borrado en cascada desde producto hacia identificadores, imágenes, compatibilidades y atributos. La referencia de listing utiliza la restricción predeterminada de la función de claves foráneas. La API de productos desactiva el registro y no ejecuta esas cascadas. El [servicio de identificadores](../src/modules/products/identifiers/product-identifier.service.ts) sí elimina físicamente códigos y bloquea el producto dentro de la transacción.

## Historial y datos iniciales

Las [ocho migraciones](../migrations) crean roles, usuarios, permisos, asignaciones, sesiones, auditoría, motocicletas y productos. Los [siete seeders](../seeders) cargan roles, permisos, asignaciones, segmentos y marcas de motocicletas, categorías y marcas de productos. Usan transacciones y `ON CONFLICT DO NOTHING`. Un conflicto omite la inserción y no actualiza automáticamente la fila existente. Para cambiar datos desplegados preparar un cambio versionado y autorizado.
