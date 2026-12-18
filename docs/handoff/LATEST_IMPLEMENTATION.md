# Última implementación · 4.3.2.4

**17 de diciembre de 2026 · [Estado](CURRENT_STATUS.md) · [Resultados](TEST_RESULTS.md) · [Revisión](PENDING_REVIEW.md)**

## Contratos y auditoría

- [Router administrativo](../../src/modules/products/product.admin.routes.ts). Lista, detalle y árbol requieren `categories.read`. Crear, editar y cambiar estado requieren `categories.manage`. Los permisos generales de productos ya no conceden acceso a categorías. Los clientes con roles personalizados deben revisar asignaciones. Marcas conserva `products.*`. Catálogo e identificadores conservan su política.
- [Controlador de marcas](../../src/modules/products/brands/product-brand.controller.ts) y [controlador de categorías](../../src/modules/products/categories/category.controller.ts). Pasan el contexto del actor autenticado al servicio.
- [Servicio de marcas](../../src/modules/products/brands/product-brand.service.ts), [servicio de categorías](../../src/modules/products/categories/category.service.ts) y [auxiliar compartido](../../src/modules/products/shared/product-audit.ts). Altas y actualizaciones incluyen la auditoría en la misma transacción. El cambio de estado reutiliza la actualización con bloqueo de fila. Una transición combinada registra los campos editados en un solo evento. Una repetición de solo estado no registra otro evento. Se reutiliza [AuditService](../../src/modules/audit/audit.service.ts).

## Configuración y pruebas

- [env.ts](../../src/config/env.ts) exige Secure en producción y con SameSite=None. [Plantilla](../../.env.example), [conexión](../../src/config/database.ts), [CLI](../../src/config/sequelize.cjs) y [control compartido](../../src/config/test-target.cjs) usan `lsg-test`. Las conexiones de pruebas requieren autorización de proceso y validación real del servidor, puerto, base y esquema. No se editó el entorno privado.
- [ESLint](../../eslint.config.mjs) admite CommonJS solo para configuración CJS. [TypeScript](../../tsconfig.json) incluye el auxiliar CJS en la compilación. [Tipos de pruebas](../../tsconfig.tests.json) comprueba las suites y configuraciones. [Scripts](../../package.json) separan [Vitest normal](../../vitest.config.mts) y [PostgreSQL](../../vitest.postgres.config.mts).
- [Pruebas de productos](../../tests/product.security.test.ts), [configuración](../../tests/config.security.test.ts) e [integración preparada](../../tests/integration/products.postgres.test.ts). Sin dependencias nuevas ni cambios de migraciones.
- Documentación sincronizada en [AGENTS](../../AGENTS.md), [API](../API.md), [seguridad](../SECURITY.md), [base de datos](../DATABASE.md), [roadmap](../ROADMAP.md), [historial](../DEVELOPMENT_LOG.md) y los cuatro documentos de handoff.
