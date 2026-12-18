# PostgreSQL y Sequelize

[Arquitectura](ARCHITECTURE.md) · [Restricciones operativas](../AGENTS.md) · [Evidencia de restauración](DEVELOPMENT_LOG.md)

## Configuración y seguridad operativa

[La aplicación](../src/config/database.ts) usa `DB_TEST_NAME` cuando `NODE_ENV=test` y `DB_NAME` en los demás entornos. [Sequelize CLI](../src/config/sequelize.cjs) mantiene configuración independiente. El destino documentado de desarrollo es `lsg_development`. Para pruebas, AGENTS.md indica `lsg-test` mientras que [env.ts](../src/config/env.ts) y la CLI usan `lsg_test` como valor predeterminado. No se ha establecido cuál existe en cada equipo.

Antes de una prueba persistente, verificar explícitamente entorno, servidor y nombre de destino para aplicación y CLI. Detenerse si el destino es ambiguo o coincide con desarrollo o producción. La discrepancia sigue pendiente.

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
