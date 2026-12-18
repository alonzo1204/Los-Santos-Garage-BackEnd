# Última implementación · 4.3.2.4

**17 de diciembre de 2026 · Seguridad de Product Catalog y Product Identifiers**

[Estado](CURRENT_STATUS.md) · [Pruebas](TEST_RESULTS.md) · [Revisión](PENDING_REVIEW.md)

## Cambio de contrato para clientes administrativos

Las rutas son relativas a `/admin/products` bajo el prefijo de la [API](../API.md).

| Operación | Permiso y comportamiento |
|---|---|
| `POST /` | `products.create` conserva la elección del estado inicial |
| `PATCH /:id` | `products.update` edita datos. Incluir `isActive` devuelve 400 incluso junto con otros campos |
| `PATCH /:id/status` con `isActive=true` | `products.update` activa o reactiva tras validar marca, si existe, y categoría |
| `PATCH /:id/status` con `isActive=false` o `DELETE /:id` | `products.delete` desactiva lógicamente. Solo `products.update` resulta en 403 |

Los clientes que enviaban el estado en el formulario general deben omitirlo y usar la ruta de estado por separado. Repetir el estado vigente no genera otro evento de transición. Eliminar un identificador sigue siendo una eliminación física.

## Archivos de implementación

| Archivos modificados | Decisión y efecto |
|---|---|
| [product.routes.ts](../../src/modules/products/catalog/product.routes.ts), [product.schema.ts](../../src/modules/products/catalog/product.schema.ts) y [product.controller.ts](../../src/modules/products/catalog/product.controller.ts) | Separar la edición del cambio de estado, seleccionar el permiso según el estado solicitado y pasar el actor al servicio |
| [product.service.ts](../../src/modules/products/catalog/product.service.ts) | Escrituras serializables. Bloquear el producto existente para edición y las referencias validadas en modo compartido. Auditar altas, ediciones y transiciones dentro de la transacción |
| [product-brand.service.ts](../../src/modules/products/brands/product-brand.service.ts) y [category.service.ts](../../src/modules/products/categories/category.service.ts) | Rechazar con 409 la desactivación de una marca o categoría con productos activos, tanto por edición como por cambio de estado |
| [product-identifier.controller.ts](../../src/modules/products/identifiers/product-identifier.controller.ts) y [product-identifier.service.ts](../../src/modules/products/identifiers/product-identifier.service.ts) | Mantener la búsqueda por producto e identificador y el bloqueo del producto. Auditar alta, edición y eliminación. Registrar el ID del principal desplazado mediante RETURNING |
| [audit.service.ts](../../src/modules/audit/audit.service.ts) | Aceptar una transacción opcional. Si falla el registro dentro de ella, interrumpir la operación con 500 y `AUDIT_WRITE_FAILED`. Mantener el comportamiento previo sin transacción |
| [error.middleware.ts](../../src/middlewares/error.middleware.ts) | Devolver 413 por exceso de tamaño y 409 para conflictos de serialización e interbloqueos |

Se crearon [product-audit.ts](../../src/modules/products/shared/product-audit.ts) para obtener el contexto autenticado y [product.security.test.ts](../../tests/product.security.test.ts) con 23 pruebas. Los eventos de edición del catálogo registran nombres de campos sin copiar el contenido de las notas internas.

La [migración existente](../../migrations/20261127121444-create-product-management.js) ya define las restricciones revisadas. No se creó ni aplicó una migración. Se actualizaron [API](../API.md), [arquitectura](../ARCHITECTURE.md), [base de datos](../DATABASE.md), [seguridad](../SECURITY.md), [roadmap](../ROADMAP.md), [historial](../DEVELOPMENT_LOG.md) y [AGENTS.md](../../AGENTS.md).
