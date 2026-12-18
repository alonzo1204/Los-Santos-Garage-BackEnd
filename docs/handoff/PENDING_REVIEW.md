# Revisión externa pendiente · 4.3.2.4

**17 de diciembre de 2026 · Fase abierta.** Revisar la [implementación](LATEST_IMPLEMENTATION.md) junto con los [límites de las pruebas](TEST_RESULTS.md).

## Prioridad alta

1. **Aislamiento de pruebas.** [AGENTS.md](../../AGENTS.md) documenta `lsg-test`, mientras [env.ts](../../src/config/env.ts) y [sequelize.cjs](../../src/config/sequelize.cjs) usan `lsg_test` por defecto. Determinar el destino aprobado y demostrar que el entorno rechaza desarrollo y producción antes de cualquier prueba persistente. Aplicar las reglas de autorización del repositorio.
2. **Concurrencia real.** Revisar el orden de bloqueos del [catálogo](../../src/modules/products/catalog/product.service.ts) y los [identificadores](../../src/modules/products/identifiers/product-identifier.service.ts). En una base aislada y autorizada, enfrentar alta o reactivación contra desactivación del padre y dos promociones de principal del mismo tipo. Verificar desde otra conexión que no quedan referencias activas inconsistentes ni dos principales. Registrar los conflictos HTTP y el estado final.
3. **Atomicidad de auditoría.** Forzar un fallo controlado de [AuditService](../../src/modules/audit/audit.service.ts) en pruebas autorizadas. Comprobar que se revierte la escritura del producto, la eliminación del identificador o el desplazamiento del principal anterior y que no quedan eventos parciales.
4. **Permisos y trazabilidad incompletos.** [product.admin.routes.ts](../../src/modules/products/product.admin.routes.ts) aún asigna `products.*` a categorías pese a existir [permisos propios](../../src/shared/constants/permissions.ts). Revisar roles con permisos parciales. Faltan eventos administrativos en [marcas](../../src/modules/products/brands/product-brand.service.ts) y [categorías](../../src/modules/products/categories/category.service.ts).

## Preguntas de arquitectura

- ¿Se aprueba mantener `products.update` para reactivar, `products.delete` para desactivar y `products.create` para elegir el estado inicial? Comprobar que los consumidores del [contrato HTTP](../API.md) dejaron de enviar `isActive` en la edición general.
- ¿Debe exigirse un principal siempre que haya códigos de un tipo? El [índice parcial](../../migrations/20261127121444-create-product-management.js) admite cero o uno. Definir el comportamiento al borrar o cambiar el tipo del principal antes de modificar esa regla.
- ¿Cómo debe responder el cliente ante un 409 de concurrencia? Distinguirlo de duplicados o referencias inactivas antes de decidir qué operaciones pueden reintentarse.

Quedan diez errores de lint en la configuración CommonJS. Registrar la resolución y las pruebas pendientes en el [historial](../DEVELOPMENT_LOG.md) antes de cerrar la [fase](../ROADMAP.md).
