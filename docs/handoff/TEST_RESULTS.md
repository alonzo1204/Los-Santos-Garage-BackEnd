# Resultados · 17 de diciembre de 2026

[Estado](CURRENT_STATUS.md) · [Implementación](LATEST_IMPLEMENTATION.md) · [Pendientes](PENDING_REVIEW.md)

| Comando | Resultado real |
|---|---|
| `npm run typecheck` | Aprobado |
| `npm run typecheck:tests` | Aprobado, incluida la suite persistente sin ejecutarla |
| `npm run build` | Aprobado. Se confirmó la copia de test-target.cjs a dist/config |
| `npm run lint` | Aprobado. Resueltos los 10 errores previos de configuración CommonJS |
| `npm test` | 75 aprobadas en 7 archivos con conexiones PostgreSQL bloqueadas |
| `git diff --check` | Sin errores de espacios en cambios rastreados. Git avisó sobre normalización LF/CRLF |
| `npm run test:postgres` | **No ejecutado**. Ocho casos preparados con escrituras que necesitan autorización |

Las cinco suites originales aportan 26 pruebas. [Seguridad de productos](../../tests/product.security.test.ts) aporta 30 y [configuración](../../tests/config.security.test.ts) aporta 19. Se ejecutó Vitest en modo test con puerto local de base inhabilitado y logging silencioso. Supertest usó HTTP local. El primer intento pasó 72 de 74. Dos respuestas 409 se debían a una categoría simulada sin `parentId: null`. Corregida la raíz pasaron 74. Se añadió un caso de rechazo de esquema inesperado y pasaron 75. También se corrigió el tipado de los dobles de actualización.

La prueba de aislamiento comprueba el rechazo antes de abrir el socket. La comprobación posterior a la conexión se probó con respuestas simuladas. Por separado se consultaron pg_database, information_schema y pg_class en transacciones de solo lectura con rollback. [Hallazgos del destino](../DATABASE.md). No se validó persistencia real, concurrencia física ni rollback físico.
