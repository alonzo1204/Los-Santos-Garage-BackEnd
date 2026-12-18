# Revisión pendiente · 17 de diciembre de 2026

[Estado](CURRENT_STATUS.md) · [Cambios](LATEST_IMPLEMENTATION.md) · [Resultados](TEST_RESULTS.md)

## Decisión previa a cualquier escritura

El servidor local de PostgreSQL en localhost:5432 confirmó `lsg-test` por la dirección ::1. El nombre efectivo anterior no coincidía. En public, information_schema no mostró tablas visibles, pero pg_class encontró 13 y ninguna coincide con los 19 modelos o los dos historiales. Se desconoce su propietario y propósito. No modificar esas tablas, ejecutar migraciones ni intentar eludir el bloqueo. Confirmar con el propietario un destino exclusivo. Si cambia el destino, revisar y aprobar primero las protecciones de [configuración](../DATABASE.md).

1. Una vez resuelto el aislamiento, pedir autorización específica para preparar el esquema de pruebas mediante las [ocho migraciones](../../migrations) si corresponde. No ejecutar seeders por defecto.
2. Pedir autorización separada para [la suite persistente](../../tests/integration/products.postgres.test.ts). Inserta un rol, permisos faltantes, asignaciones, usuario y sesión sintéticos, marcas, categorías, productos, identificadores y eventos. Actualiza estados y principales, fuerza fallos, elimina identificadores y limpia las filas de prueba. Usa transacciones independientes con commits reales. Una interrupción puede dejar residuos.
3. Confirmar unicidad de SKU, slug y códigos normalizados, FK, dos promociones simultáneas, carreras de creación y reactivación frente a ambas desactivaciones, respuesta HTTP 409 y rollback de edición, sustitución y eliminación. Comprobar que eliminar el principal deja cero principales sin promoción automática.

## Revisión externa

- Confirmar permisos de roles personalizados tras separar lectura y gestión de categorías. Revisar [RBAC](../../src/modules/products/product.admin.routes.ts) y [API](../API.md).
- Verificar con persistencia real el rollback de marcas y categorías. La suite preparada de fallos físicos cubre catálogo e identificadores. Los fallos de marcas y categorías solo se probaron con dobles.
- Revisar las transacciones serializables y el tratamiento de conflictos bajo carga. Mantener [4.3.2.4](../ROADMAP.md) abierta hasta disponer de evidencia.
